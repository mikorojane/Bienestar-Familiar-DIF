
import re
from datetime import datetime, date
from flask import Blueprint, request, jsonify
from app.config.conexion import conectar

seguimientos_bp = Blueprint("seguimientos", __name__)

ESTADOS_SEGUIMIENTO = [
    "Pendiente",
    "En proceso",
    "Realizado",
    "Cancelado"
]


# VALIDAR los datos de un seguimiento
def validar_datos(datos):
    id_solicitud = datos.get("id_solicitud")
    fecha = datos.get("fecha_seguimiento")
    observaciones = datos.get("observaciones")
    estado = datos.get("estado") or "En proceso"

    if (
        isinstance(id_solicitud, bool)
        or not re.fullmatch(r"[1-9]\d*", str(id_solicitud).strip())
    ):
        return None, "Selecciona una solicitud válida."

    id_solicitud = int(id_solicitud)

    if not isinstance(fecha, str) or not fecha.strip():
        return None, "La fecha de seguimiento es obligatoria."

    fecha = fecha.strip()

    try:
        fecha_validada = datetime.strptime(fecha, "%Y-%m-%d").date()
    except ValueError:
        return None, "La fecha debe ser válida y tener el formato AAAA-MM-DD."

    # No permitir fechas anteriores al día actual.
    if fecha_validada < date.today():
        return None, "No puedes registrar un seguimiento con una fecha anterior a hoy."

    if not isinstance(observaciones, str):
        return None, "Las observaciones deben ser texto."

    observaciones = observaciones.strip()

    if not observaciones:
        return None, "Las observaciones son obligatorias."

    if len(observaciones) > 2000:
        return None, "Las observaciones no deben superar los 2000 caracteres."

    if not re.search(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]", observaciones):
        return None, "Las observaciones deben contener texto descriptivo."

    if not re.fullmatch(
        r"[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ"
        r"\s.,;:¿?¡!()#º°/\-+'\"%]+",
        observaciones
    ):
        return None, "Las observaciones contienen caracteres no permitidos."

    if not isinstance(estado, str):
        return None, "El estado seleccionado no es válido."

    estado = estado.strip()

    if estado not in ESTADOS_SEGUIMIENTO:
        return None, "Selecciona un estado permitido."

    return {
        "id_solicitud": id_solicitud,
        "fecha_seguimiento": fecha,
        "observaciones": observaciones,
        "estado": estado
    }, None


# GET: consultar todos los seguimientos
@seguimientos_bp.route("/api/seguimientos", methods=["GET"])
def listar_seguimientos():
    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error de conexión a la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                seg.id_seguimiento,
                seg.id_solicitud,
                seg.fecha_seguimiento,
                seg.observaciones,
                seg.estado,
                s.id_beneficiario,
                b.nombre AS beneficiario,
                s.tipo_apoyo,
                s.estado AS estado_solicitud
            FROM seguimientos seg
            INNER JOIN solicitudes s
                ON seg.id_solicitud = s.id_solicitud
            INNER JOIN beneficiarios b
                ON s.id_beneficiario = b.id_beneficiario
            ORDER BY seg.id_seguimiento DESC
        """)

        seguimientos = cursor.fetchall()

        for seguimiento in seguimientos:
            if seguimiento["fecha_seguimiento"]:
                seguimiento["fecha_seguimiento"] = (
                    seguimiento["fecha_seguimiento"].isoformat()
                )

        return jsonify(seguimientos), 200

    except Exception:
        return jsonify({
            "message": "No fue posible consultar los seguimientos."
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# POST: crear un seguimiento
@seguimientos_bp.route("/api/seguimientos", methods=["POST"])
def crear_seguimiento():
    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "message": "Los datos enviados no son válidos."
        }), 400

    datos, error = validar_datos(datos)

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error de conexión a la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT id_solicitud
            FROM solicitudes
            WHERE id_solicitud = %s
        """, (datos["id_solicitud"],))

        if cursor.fetchone() is None:
            return jsonify({
                "message": "La solicitud seleccionada no existe."
            }), 400

        cursor.execute("""
            INSERT INTO seguimientos (
                id_solicitud,
                fecha_seguimiento,
                observaciones,
                estado
            )
            VALUES (%s, %s, %s, %s)
        """, (
            datos["id_solicitud"],
            datos["fecha_seguimiento"],
            datos["observaciones"],
            datos["estado"]
        ))

        id_seguimiento = cursor.lastrowid

        # Si el seguimiento está realizado, atender la solicitud relacionada.
        if datos["estado"] == "Realizado":
            cursor.execute("""
                UPDATE solicitudes
                SET estado = 'Atendida'
                WHERE id_solicitud = %s
            """, (datos["id_solicitud"],))

        conexion.commit()

        return jsonify({
            "success": True,
            "message": (
                "Seguimiento registrado y solicitud marcada como atendida."
                if datos["estado"] == "Realizado"
                else "Seguimiento registrado correctamente."
            ),
            "id_seguimiento": id_seguimiento
        }), 201

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": "No fue posible registrar el seguimiento."
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# PUT: actualizar un seguimiento
@seguimientos_bp.route("/api/seguimientos/<int:id>", methods=["PUT"])
def actualizar_seguimiento(id):
    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "message": "Los datos enviados no son válidos."
        }), 400

    datos, error = validar_datos(datos)

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error de conexión a la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT id_seguimiento
            FROM seguimientos
            WHERE id_seguimiento = %s
        """, (id,))

        if cursor.fetchone() is None:
            return jsonify({
                "message": "El seguimiento no existe."
            }), 404

        cursor.execute("""
            SELECT id_solicitud
            FROM solicitudes
            WHERE id_solicitud = %s
        """, (datos["id_solicitud"],))

        if cursor.fetchone() is None:
            return jsonify({
                "message": "La solicitud seleccionada no existe."
            }), 400

        cursor.execute("""
            UPDATE seguimientos
            SET id_solicitud = %s,
                fecha_seguimiento = %s,
                observaciones = %s,
                estado = %s
            WHERE id_seguimiento = %s
        """, (
            datos["id_solicitud"],
            datos["fecha_seguimiento"],
            datos["observaciones"],
            datos["estado"],
            id
        ))

        # Si se marca como realizado, actualizar la solicitud relacionada.
        if datos["estado"] == "Realizado":
            cursor.execute("""
                UPDATE solicitudes
                SET estado = 'Atendida'
                WHERE id_solicitud = %s
            """, (datos["id_solicitud"],))

        conexion.commit()

        return jsonify({
            "success": True,
            "message": (
                "Seguimiento actualizado y solicitud marcada como atendida."
                if datos["estado"] == "Realizado"
                else "Seguimiento actualizado correctamente."
            )
        }), 200

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": "No fue posible actualizar el seguimiento."
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# DELETE: eliminar un seguimiento
@seguimientos_bp.route("/api/seguimientos/<int:id>", methods=["DELETE"])
def eliminar_seguimiento(id):
    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error de conexión a la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            DELETE FROM seguimientos
            WHERE id_seguimiento = %s
        """, (id,))

        if cursor.rowcount == 0:
            return jsonify({
                "message": "El seguimiento no existe."
            }), 404

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Seguimiento eliminado correctamente."
        }), 200

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": "No fue posible eliminar el seguimiento."
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()