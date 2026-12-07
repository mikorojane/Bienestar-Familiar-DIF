import re
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import Blueprint, request, jsonify
from app.config.conexion import conectar

solicitudes_bp = Blueprint("solicitudes", __name__)

ESTADOS_ACTIVOS = ("Pendiente", "En proceso")

TIPOS_APOYO = (
    "Alimentario",
    "Psicologico",
    "Medico",
    "Economico",
    "Asesoria",
    "Otro"
)

# Solo permite letras, espacios y signos de puntuación.
# No permite números en ninguna parte de la descripción.
PATRON_DESCRIPCION = re.compile(
    r"""[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.,;:()¿?¡!'" /-]+"""
)


def validar_datos(datos):
    if not isinstance(datos, dict):
        return None, "Los datos deben enviarse en formato JSON"

    id_beneficiario = datos.get("id_beneficiario")
    tipo_apoyo = datos.get("tipo_apoyo")
    fecha = datos.get("fecha")
    descripcion = datos.get("descripcion")

    if not all([
        id_beneficiario,
        tipo_apoyo,
        fecha,
        descripcion
    ]):
        return None, "Completa todos los campos obligatorios"

    # Validar que el ID sea un entero positivo.
    try:
        id_beneficiario = int(id_beneficiario)

        if id_beneficiario <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return None, "El beneficiario seleccionado no es válido"

    if tipo_apoyo not in TIPOS_APOYO:
        return None, "Selecciona un tipo de apoyo válido"

    if not isinstance(fecha, str):
        return None, "La fecha no es válida"

    try:
        fecha_validada = datetime.strptime(
            fecha, "%Y-%m-%d"
        ).date()
    except ValueError:
        return None, "La fecha debe tener el formato AAAA-MM-DD"

    fecha_actual = datetime.now(
        ZoneInfo("America/Mexico_City")
    ).date()

    if fecha_validada < fecha_actual:
        return None, "La fecha no puede ser anterior al día actual"

    if not isinstance(descripcion, str):
        return None, "La descripción debe ser texto"

    descripcion = descripcion.strip()

    if not descripcion:
        return None, "La descripción no puede estar vacía"

    if len(descripcion) > 500:
        return None, "La descripción no puede superar los 500 caracteres"

    if not re.search(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]", descripcion):
        return None, "La descripción debe contener letras"

    if not PATRON_DESCRIPCION.fullmatch(descripcion):
        return None, (
            "La descripción solo puede contener letras, espacios "
            "y signos de puntuación. No se permiten números."
        )

    return {
        "id_beneficiario": id_beneficiario,
        "tipo_apoyo": tipo_apoyo,
        "fecha": fecha,
        "descripcion": descripcion
    }, None


# CONSULTAR todas las solicitudes
@solicitudes_bp.route("/api/solicitudes", methods=["GET"])
def obtener_solicitudes():
    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error al conectar con la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor(dictionary=True)

        consulta = """
            SELECT
                s.id_solicitud,
                s.id_beneficiario,
                b.nombre AS beneficiario,
                s.tipo_apoyo,
                s.fecha,
                s.descripcion,
                s.estado
            FROM solicitudes s
            INNER JOIN beneficiarios b
                ON s.id_beneficiario = b.id_beneficiario
            ORDER BY s.id_solicitud DESC
        """

        cursor.execute(consulta)
        solicitudes = cursor.fetchall()

        for solicitud in solicitudes:
            if solicitud["fecha"]:
                solicitud["fecha"] = solicitud["fecha"].isoformat()

        return jsonify(solicitudes), 200

    except Exception:
        return jsonify({
            "message": "No se pudieron consultar las solicitudes"
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# CREAR una solicitud
@solicitudes_bp.route("/api/solicitudes", methods=["POST"])
def crear_solicitud():
    datos, error = validar_datos(request.get_json(silent=True))

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error al conectar con la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        # Comprobar que el beneficiario exista.
        cursor.execute(
            """
            SELECT id_beneficiario
            FROM beneficiarios
            WHERE id_beneficiario = %s
            """,
            (datos["id_beneficiario"],)
        )

        if cursor.fetchone() is None:
            return jsonify({
                "message": "El beneficiario seleccionado no existe"
            }), 400

        # Impedir más de una solicitud activa por beneficiario.
        cursor.execute(
            """
            SELECT id_solicitud
            FROM solicitudes
            WHERE id_beneficiario = %s
              AND estado IN (%s, %s)
            LIMIT 1
            """,
            (
                datos["id_beneficiario"],
                ESTADOS_ACTIVOS[0],
                ESTADOS_ACTIVOS[1]
            )
        )

        if cursor.fetchone() is not None:
            return jsonify({
                "message": (
                    "Este beneficiario ya tiene una solicitud pendiente "
                    "o en proceso. Registra otra cuando la anterior "
                    "esté atendida o cancelada."
                )
            }), 409

        # Toda solicitud nueva comienza como Pendiente.
        consulta = """
            INSERT INTO solicitudes
                (id_beneficiario, tipo_apoyo, fecha, descripcion, estado)
            VALUES (%s, %s, %s, %s, %s)
        """

        cursor.execute(
            consulta,
            (
                datos["id_beneficiario"],
                datos["tipo_apoyo"],
                datos["fecha"],
                datos["descripcion"],
                "Pendiente"
            )
        )

        id_nueva_solicitud = cursor.lastrowid
        conexion.commit()

        return jsonify({
            "message": "Solicitud registrada correctamente",
            "id_solicitud": id_nueva_solicitud
        }), 201

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": "Ocurrió un error al registrar la solicitud"
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# EDITAR una solicitud sin cambiar su estado.
# El estado se gestiona desde Seguimientos.
@solicitudes_bp.route("/api/solicitudes/<int:id>", methods=["PUT"])
def editar_solicitud(id):
    datos, error = validar_datos(request.get_json(silent=True))

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error al conectar con la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            """
            SELECT id_solicitud, id_beneficiario, estado
            FROM solicitudes
            WHERE id_solicitud = %s
            """,
            (id,)
        )

        solicitud_actual = cursor.fetchone()

        if solicitud_actual is None:
            return jsonify({
                "message": "La solicitud no existe"
            }), 404

        cursor.execute(
            """
            SELECT id_beneficiario
            FROM beneficiarios
            WHERE id_beneficiario = %s
            """,
            (datos["id_beneficiario"],)
        )

        if cursor.fetchone() is None:
            return jsonify({
                "message": "El beneficiario seleccionado no existe"
            }), 400

        # Si la solicitud actual está activa, comprobar que el
        # beneficiario no tenga otra solicitud activa.
        estado_actual = solicitud_actual[2]

        if estado_actual in ESTADOS_ACTIVOS:
            cursor.execute(
                """
                SELECT id_solicitud
                FROM solicitudes
                WHERE id_beneficiario = %s
                  AND estado IN (%s, %s)
                  AND id_solicitud <> %s
                LIMIT 1
                """,
                (
                    datos["id_beneficiario"],
                    ESTADOS_ACTIVOS[0],
                    ESTADOS_ACTIVOS[1],
                    id
                )
            )

            if cursor.fetchone() is not None:
                return jsonify({
                    "message": (
                        "Este beneficiario ya tiene otra solicitud "
                        "pendiente o en proceso."
                    )
                }), 409

        # No se modifica estado aquí.
        consulta = """
            UPDATE solicitudes
            SET id_beneficiario = %s,
                tipo_apoyo = %s,
                fecha = %s,
                descripcion = %s
            WHERE id_solicitud = %s
        """

        cursor.execute(
            consulta,
            (
                datos["id_beneficiario"],
                datos["tipo_apoyo"],
                datos["fecha"],
                datos["descripcion"],
                id
            )
        )

        conexion.commit()

        return jsonify({
            "message": "Solicitud actualizada correctamente"
        }), 200

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": "Ocurrió un error al actualizar la solicitud"
        }), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# ELIMINAR una solicitud
@solicitudes_bp.route("/api/solicitudes/<int:id>", methods=["DELETE"])
def eliminar_solicitud(id):
    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error al conectar con la base de datos"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            "DELETE FROM solicitudes WHERE id_solicitud = %s",
            (id,)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "message": "La solicitud no existe"
            }), 404

        conexion.commit()

        return jsonify({
            "message": "Solicitud eliminada correctamente"
        }), 200

    except Exception:
        conexion.rollback()
        return jsonify({
            "message": (
                "No se pudo eliminar la solicitud. "
                "Comprueba si tiene seguimientos relacionados."
            )
        }), 409

    finally:
        if cursor:
            cursor.close()
        conexion.close()