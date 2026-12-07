from functools import wraps
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from app.config.conexion import conectar

usuarios_bp = Blueprint("usuarios", __name__)

ROLES_PERMITIDOS = [
    "Administrador",
    "Empleado",
    "Consulta"
]


# VERIFICAR que el usuario tenga permisos de administrador
# El rol se consulta directamente en la base de datos.
def administrador_requerido(funcion):
    @wraps(funcion)
    def decorador(*args, **kwargs):

        id_usuario = get_jwt_identity()

        conexion = conectar()

        if conexion is None:
            return jsonify({
                "success": False,
                "message": "No se pudo conectar con la base de datos."
            }), 500

        cursor = None

        try:
            cursor = conexion.cursor()

            cursor.execute(
                "SELECT rol FROM usuario WHERE id = %s",
                (id_usuario,)
            )

            usuario = cursor.fetchone()

            if not usuario:
                return jsonify({
                    "success": False,
                    "message": "La cuenta no existe."
                }), 401

            if usuario[0] != "Administrador":
                return jsonify({
                    "success": False,
                    "message": "No tienes permisos para realizar esta operación."
                }), 403

        except Exception as e:
            return jsonify({
                "success": False,
                "message": f"Error al verificar permisos: {str(e)}"
            }), 500

        finally:
            if cursor:
                cursor.close()

            conexion.close()

        return funcion(*args, **kwargs)

    return decorador


# GENERAR hash de una contraseña
def generar_hash(password):
    return generate_password_hash(password)


# VERIFICAR contraseñas nuevas y antiguas
def verificar_password(password_guardada, password_ingresada):

    if password_guardada.startswith(("scrypt:", "pbkdf2:")):
        return check_password_hash(
            password_guardada,
            password_ingresada
        )

    # Compatibilidad temporal con contraseñas antiguas
    # que todavía estén almacenadas en texto plano.
    return password_guardada == password_ingresada


# GET: consultar todos los usuarios
@usuarios_bp.route("/api/usuarios", methods=["GET"])
@jwt_required()
@administrador_requerido
def obtener_usuarios():

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            """
            SELECT id, username, rol
            FROM usuario
            ORDER BY id
            """
        )

        usuarios = cursor.fetchall()

        lista = []

        for usuario in usuarios:
            lista.append({
                "id": usuario[0],
                "username": usuario[1],
                "rol": usuario[2]
            })

        return jsonify(lista), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error al consultar usuarios: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()


# POST: crear un usuario
@usuarios_bp.route("/api/usuarios", methods=["POST"])
@jwt_required()
@administrador_requerido
def crear_usuario():

    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "success": False,
            "message": "Se requieren datos en formato JSON."
        }), 400

    username = datos.get("username")
    password = datos.get("password")
    rol = datos.get("rol", "Empleado")

    if not isinstance(username, str) or not username.strip():
        return jsonify({
            "success": False,
            "message": "El nombre de usuario es obligatorio."
        }), 400

    if not isinstance(password, str) or not password.strip():
        return jsonify({
            "success": False,
            "message": "La contraseña es obligatoria."
        }), 400

    if len(password) < 8:
        return jsonify({
            "success": False,
            "message": "La contraseña debe tener al menos 8 caracteres."
        }), 400

    username = username.strip()

    if not isinstance(rol, str) or rol not in ROLES_PERMITIDOS:
        return jsonify({
            "success": False,
            "message": "El rol seleccionado no es válido."
        }), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            "SELECT id FROM usuario WHERE username = %s",
            (username,)
        )

        if cursor.fetchone():
            return jsonify({
                "success": False,
                "message": "Ese nombre de usuario ya existe."
            }), 409

        password_hash = generar_hash(password)

        cursor.execute(
            """
            INSERT INTO usuario (username, password, rol)
            VALUES (%s, %s, %s)
            """,
            (username, password_hash, rol)
        )

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Usuario registrado correctamente."
        }), 201

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error al registrar usuario: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()


# PUT: actualizar nombre de usuario y rol
@usuarios_bp.route("/api/usuarios/<int:id>", methods=["PUT"])
@jwt_required()
@administrador_requerido
def actualizar_usuario(id):

    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "success": False,
            "message": "Se requieren datos en formato JSON."
        }), 400

    username = datos.get("username")
    rol = datos.get("rol")

    if not isinstance(username, str) or not username.strip():
        return jsonify({
            "success": False,
            "message": "El nombre de usuario es obligatorio."
        }), 400

    username = username.strip()

    if not isinstance(rol, str) or rol not in ROLES_PERMITIDOS:
        return jsonify({
            "success": False,
            "message": "El rol seleccionado no es válido."
        }), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            """
            SELECT id, username, rol
            FROM usuario
            WHERE id = %s
            """,
            (id,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return jsonify({
                "success": False,
                "message": "El usuario no existe."
            }), 404

        # Evitar modificar el rol de admin_dif
        if usuario[1] == "admin_dif" and rol != "Administrador":
            return jsonify({
                "success": False,
                "message": "No puedes quitar el rol de Administrador a la cuenta principal."
            }), 400

        cursor.execute(
            """
            SELECT id
            FROM usuario
            WHERE username = %s AND id != %s
            """,
            (username, id)
        )

        if cursor.fetchone():
            return jsonify({
                "success": False,
                "message": "Ese nombre de usuario ya está registrado."
            }), 409

        # Evitar que el sistema se quede sin administradores
        if usuario[2] == "Administrador" and rol != "Administrador":

            cursor.execute(
                """
                SELECT COUNT(*)
                FROM usuario
                WHERE rol = 'Administrador'
                """
            )

            cantidad_admins = cursor.fetchone()[0]

            if cantidad_admins <= 1:
                return jsonify({
                    "success": False,
                    "message": "No puedes quitar el rol al último Administrador."
                }), 400

        cursor.execute(
            """
            UPDATE usuario
            SET username = %s, rol = %s
            WHERE id = %s
            """,
            (username, rol, id)
        )

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Usuario actualizado correctamente."
        }), 200

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error al actualizar usuario: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()


# POST: restablecer la contraseña de otro usuario
# SOLAMENTE un administrador puede realizar esta operación.
# Debe confirmar su propia contraseña actual.
@usuarios_bp.route(
    "/api/usuarios/<int:id>/restablecer-password",
    methods=["POST"]
)
@jwt_required()
@administrador_requerido
def restablecer_password(id):

    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "success": False,
            "message": "Se requieren datos en formato JSON."
        }), 400

    password_actual = datos.get("password_actual")
    password_nueva = datos.get("password")

    if not isinstance(password_actual, str) or not password_actual:
        return jsonify({
            "success": False,
            "message": "Debes escribir tu contraseña actual de administrador."
        }), 400

    if not isinstance(password_nueva, str) or not password_nueva.strip():
        return jsonify({
            "success": False,
            "message": "La nueva contraseña es obligatoria."
        }), 400

    if len(password_nueva) < 8:
        return jsonify({
            "success": False,
            "message": "La contraseña debe tener al menos 8 caracteres."
        }), 400

    id_administrador = get_jwt_identity()

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        # Verificar la contraseña actual del administrador
        cursor.execute(
            """
            SELECT password, rol
            FROM usuario
            WHERE id = %s
            """,
            (id_administrador,)
        )

        administrador = cursor.fetchone()

        if not administrador:
            return jsonify({
                "success": False,
                "message": "La cuenta del administrador no existe."
            }), 401

        if administrador[1] != "Administrador":
            return jsonify({
                "success": False,
                "message": "No tienes permisos para realizar esta operación."
            }), 403

        if not verificar_password(
            administrador[0],
            password_actual
        ):
            return jsonify({
                "success": False,
                "message": "Tu contraseña actual es incorrecta."
            }), 401

        # Comprobar que existe el usuario seleccionado
        cursor.execute(
            """
            SELECT id, password
            FROM usuario
            WHERE id = %s
            """,
            (id,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return jsonify({
                "success": False,
                "message": "El usuario seleccionado no existe."
            }), 404

        # Evitar reutilizar la contraseña anterior de esa cuenta
        if verificar_password(usuario[1], password_nueva):
            return jsonify({
                "success": False,
                "message": "La nueva contraseña debe ser diferente a la anterior."
            }), 400

        password_hash = generar_hash(password_nueva)

        cursor.execute(
            """
            UPDATE usuario
            SET password = %s
            WHERE id = %s
            """,
            (password_hash, id)
        )

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "La contraseña del usuario se restableció correctamente."
        }), 200

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error al restablecer la contraseña: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()


# POST: cambiar la contraseña del usuario que inició sesión
# Cualquier usuario autenticado puede cambiar su propia contraseña.
@usuarios_bp.route("/api/usuarios/cambiar-password", methods=["POST"])
@jwt_required()
def cambiar_password():

    datos = request.get_json(silent=True)

    if not isinstance(datos, dict):
        return jsonify({
            "success": False,
            "message": "Se requieren datos en formato JSON."
        }), 400

    password_actual = datos.get("password_actual")
    password_nueva = datos.get("password_nueva")

    if not isinstance(password_actual, str) or not password_actual:
        return jsonify({
            "success": False,
            "message": "La contraseña actual es obligatoria."
        }), 400

    if not isinstance(password_nueva, str) or not password_nueva.strip():
        return jsonify({
            "success": False,
            "message": "La nueva contraseña es obligatoria."
        }), 400

    if len(password_nueva) < 8:
        return jsonify({
            "success": False,
            "message": "La contraseña debe tener al menos 8 caracteres."
        }), 400

    if password_actual == password_nueva:
        return jsonify({
            "success": False,
            "message": "La nueva contraseña debe ser diferente a la actual."
        }), 400

    id_usuario = get_jwt_identity()

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            """
            SELECT password
            FROM usuario
            WHERE id = %s
            """,
            (id_usuario,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return jsonify({
                "success": False,
                "message": "El usuario no existe."
            }), 404

        if not verificar_password(usuario[0], password_actual):
            return jsonify({
                "success": False,
                "message": "La contraseña actual es incorrecta."
            }), 401

        password_hash = generar_hash(password_nueva)

        cursor.execute(
            """
            UPDATE usuario
            SET password = %s
            WHERE id = %s
            """,
            (password_hash, id_usuario)
        )

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Tu contraseña se cambió correctamente."
        }), 200

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error al cambiar la contraseña: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()


# DELETE: eliminar un usuario
@usuarios_bp.route("/api/usuarios/<int:id>", methods=["DELETE"])
@jwt_required()
@administrador_requerido
def eliminar_usuario(id):

    id_usuario_actual = get_jwt_identity()

    # Evitar que un administrador elimine su propia cuenta
    if str(id) == str(id_usuario_actual):
        return jsonify({
            "success": False,
            "message": "No puedes eliminar la cuenta con la que tienes iniciada sesión."
        }), 400

    conexion = conectar()

    if conexion is None:
        return jsonify({
            "success": False,
            "message": "No se pudo conectar con la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor()

        cursor.execute(
            """
            SELECT id, username, rol
            FROM usuario
            WHERE id = %s
            """,
            (id,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return jsonify({
                "success": False,
                "message": "El usuario no existe."
            }), 404

        # Evitar eliminar la cuenta principal
        if usuario[1] == "admin_dif":
            return jsonify({
                "success": False,
                "message": "No puedes eliminar la cuenta principal del sistema."
            }), 400

        # Evitar eliminar al último administrador
        if usuario[2] == "Administrador":

            cursor.execute(
                """
                SELECT COUNT(*)
                FROM usuario
                WHERE rol = 'Administrador'
                """
            )

            cantidad_admins = cursor.fetchone()[0]

            if cantidad_admins <= 1:
                return jsonify({
                    "success": False,
                    "message": "No puedes eliminar al último Administrador."
                }), 400

        cursor.execute(
            "DELETE FROM usuario WHERE id = %s",
            (id,)
        )

        conexion.commit()

        return jsonify({
            "success": True,
            "message": "Usuario eliminado correctamente."
        }), 200

    except Exception as e:
        conexion.rollback()

        return jsonify({
            "success": False,
            "message": f"Error al eliminar usuario: {str(e)}"
        }), 500

    finally:
        if cursor:
            cursor.close()

        conexion.close()