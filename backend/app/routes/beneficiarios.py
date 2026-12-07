import re
from flask import Blueprint, request, jsonify
from app.config.conexion import conectar

beneficiarios_bp = Blueprint("beneficiarios", __name__)



def validar_datos(datos):
    nombre = datos.get("nombre")
    edad = datos.get("edad")
    telefono = datos.get("telefono")
    domicilio = datos.get("domicilio")

    if not isinstance(nombre, str):
        return None, "El nombre debe contener letras."

    if not isinstance(telefono, str):
        return None, "El teléfono debe contener 10 dígitos."

    if not isinstance(domicilio, str):
        return None, "El domicilio no es válido."

    nombre = nombre.strip()
    telefono = telefono.strip()
    domicilio = domicilio.strip()

    if not nombre or not edad and edad != 0 or not telefono or not domicilio:
        return None, "Todos los campos son obligatorios."

    # Nombre: letras, acentos, espacios, guiones y apóstrofos
    if not re.fullmatch(
        r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*",
        nombre
    ):
        return None, "El nombre solo puede contener letras, espacios y guiones."

    if len(nombre) > 100:
        return None, "El nombre no debe superar los 100 caracteres."

    # Edad: solo números enteros del 0 al 120
    if isinstance(edad, bool) or not re.fullmatch(r"\d+", str(edad).strip()):
        return None, "La edad debe ser un número entero."

    edad = int(edad)

    if edad < 0 or edad > 120:
        return None, "La edad debe estar entre 0 y 120."

    # Teléfono: exactamente 10 números
    if not re.fullmatch(r"\d{10}", telefono):
        return None, "El teléfono debe contener exactamente 10 dígitos."

    # Domicilio: letras, números y signos habituales de una dirección
    if not re.fullmatch(
        r"[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ #.,/º°()\-]+",
        domicilio
    ):
        return None, "El domicilio contiene caracteres no permitidos."

    if len(domicilio) > 200:
        return None, "El domicilio no debe superar los 200 caracteres."

    return {
        "nombre": nombre,
        "edad": edad,
        "telefono": telefono,
        "domicilio": domicilio
    }, None


# GET: consultar todos los beneficiarios
@beneficiarios_bp.route("/api/beneficiarios", methods=["GET"])
def listar_beneficiarios():
    conexion = conectar()

    if conexion is None:
        return jsonify({"message": "Error de conexión a la base de datos"}), 500

    cursor = None

    try:
        cursor = conexion.cursor(dictionary=True)

        cursor.execute("""
            SELECT id_beneficiario, nombre, edad, telefono, domicilio
            FROM beneficiarios
            ORDER BY id_beneficiario DESC
        """)

        beneficiarios = cursor.fetchall()
        return jsonify(beneficiarios), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# POST: crear un beneficiario
@beneficiarios_bp.route("/api/beneficiarios", methods=["POST"])
def crear_beneficiario():
    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({"message": "Los datos enviados no son válidos"}), 400

    datos, error = validar_datos(datos)

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({"message": "Error de conexión a la base de datos"}), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            INSERT INTO beneficiarios
                (nombre, edad, telefono, domicilio)
            VALUES (%s, %s, %s, %s)
        """, (
            datos["nombre"],
            datos["edad"],
            datos["telefono"],
            datos["domicilio"]
        ))

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Beneficiario registrado correctamente",
            "id_beneficiario": cursor.lastrowid
        }), 201

    except Exception as e:
        conexion.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# PUT: actualizar un beneficiario
@beneficiarios_bp.route("/api/beneficiarios/<int:id>", methods=["PUT"])
def actualizar_beneficiario(id):
    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({"message": "Los datos enviados no son válidos"}), 400

    datos, error = validar_datos(datos)

    if error:
        return jsonify({"message": error}), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({"message": "Error de conexión a la base de datos"}), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            SELECT id_beneficiario
            FROM beneficiarios
            WHERE id_beneficiario = %s
        """, (id,))

        if cursor.fetchone() is None:
            return jsonify({"message": "Beneficiario no encontrado"}), 404

        cursor.execute("""
            UPDATE beneficiarios
            SET nombre = %s,
                edad = %s,
                telefono = %s,
                domicilio = %s
            WHERE id_beneficiario = %s
        """, (
            datos["nombre"],
            datos["edad"],
            datos["telefono"],
            datos["domicilio"],
            id
        ))

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Beneficiario actualizado correctamente"
        }), 200

    except Exception as e:
        conexion.rollback()
        return jsonify({"message": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        conexion.close()


# DELETE: eliminar un beneficiario
@beneficiarios_bp.route("/api/beneficiarios/<int:id>", methods=["DELETE"])
def eliminar_beneficiario(id):
    conexion = conectar()

    if conexion is None:
        return jsonify({"message": "Error de conexión a la base de datos"}), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute("""
            DELETE FROM beneficiarios
            WHERE id_beneficiario = %s
        """, (id,))

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Beneficiario no encontrado"
            }), 404

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Beneficiario eliminado correctamente"
        }), 200

    except Exception:
        conexion.rollback()

        return jsonify({
            "message": (
                "No se puede eliminar este beneficiario porque puede "
                "tener solicitudes asociadas."
            )
        }), 409

    finally:
        if cursor:
            cursor.close()
        conexion.close()