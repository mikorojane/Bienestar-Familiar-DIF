from flask import Blueprint, jsonify
from app.config.conexion import conectar

reportes_bp = Blueprint("reportes", __name__)


@reportes_bp.route("/api/reportes/resumen", methods=["GET"])
def obtener_resumen():
    conexion = conectar()

    if conexion is None:
        return jsonify({
            "message": "Error de conexión a la base de datos."
        }), 500

    cursor = None

    try:
        cursor = conexion.cursor(dictionary=True)

        # Total de beneficiarios
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM beneficiarios
        """)
        total_beneficiarios = cursor.fetchone()["total"]

        # Total de solicitudes
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM solicitudes
        """)
        total_solicitudes = cursor.fetchone()["total"]

        # Solicitudes agrupadas por estado
        cursor.execute("""
            SELECT estado, COUNT(*) AS total
            FROM solicitudes
            GROUP BY estado
        """)
        solicitudes_por_estado = cursor.fetchall()

        # Total de seguimientos
        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM seguimientos
        """)
        total_seguimientos = cursor.fetchone()["total"]

        return jsonify({
            "total_beneficiarios": total_beneficiarios,
            "total_solicitudes": total_solicitudes,
            "total_seguimientos": total_seguimientos,
            "solicitudes_por_estado": solicitudes_por_estado
        }), 200

    except Exception as error:
        print(f"Error al generar el resumen de reportes: {error}")

        return jsonify({
            "message": "No fue posible generar el resumen de reportes."
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        conexion.close()