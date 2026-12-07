
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash, check_password_hash
from app.config.conexion import conectar

login_bp = Blueprint("login", __name__)


@login_bp.route("/api/login", methods=["POST"])
def login():
    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "success": False,
            "message": "El cuerpo de la petición debe ser un objeto JSON"
        }), 400

    username = datos.get("username")
    password = datos.get("password")

    if not username or not password:
        return jsonify({
            "success": False,
            "message": "Username y contraseña son obligatorios"
        }), 400

    if not isinstance(username, str) or not isinstance(password, str):
        return jsonify({
            "success": False,
            "message": "Los datos de acceso no son válidos"
        }), 400

    username = username.strip()

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos del DIF"
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        consulta = """
            SELECT id, username, password, rol
            FROM usuario
            WHERE username = %s
        """

        cursor.execute(consulta, (username,))
        usuario = cursor.fetchone()

        if usuario:
            password_guardada = usuario[2]

            if password_guardada.startswith(("scrypt:", "pbkdf2:")):
                password_correcta = check_password_hash(
                    password_guardada,
                    password
                )
            else:
                password_correcta = password == password_guardada

                # Convertir la contraseña antigua a hash
                if password_correcta:
                    password_hash = generate_password_hash(password)

                    cursor.execute(
                        """
                        UPDATE usuario
                        SET password = %s
                        WHERE id = %s
                        """,
                        (password_hash, usuario[0])
                    )

                    conexion.commit()

            if password_correcta:
                token = create_access_token(
                    identity=str(usuario[0]),
                    additional_claims={
                        "username": usuario[1],
                        "rol": usuario[3]
                    }
                )

                return jsonify({
                    "success": True,
                    "message": "Inicio de sesión correcto en el sistema DIF",
                    "id": usuario[0],
                    "username": usuario[1],
                    "rol": usuario[3],
                    "access_token": token
                }), 200

        return jsonify({
            "success": False,
            "message": "Usuario o contraseña incorrectos"
        }), 401

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error en la consulta: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        if conexion:
            conexion.close()