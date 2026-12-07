from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from datetime import timedelta

from app.routes.login import login_bp
from app.routes.usuarios import usuarios_bp
from app.routes.beneficiarios import beneficiarios_bp
from app.routes.solicitudes import solicitudes_bp
from app.routes.seguimientos import seguimientos_bp
from app.routes.reportes import reportes_bp

app = Flask(__name__)

CORS(app)

# Configuración de autenticación JWT
app.config["JWT_SECRET_KEY"] = "bienestar_dif_clave_secreta_cambiar"
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=2)

jwt = JWTManager(app)

# Registrar las rutas
app.register_blueprint(login_bp)
app.register_blueprint(usuarios_bp)
app.register_blueprint(beneficiarios_bp)
app.register_blueprint(solicitudes_bp)
app.register_blueprint(seguimientos_bp)
app.register_blueprint(reportes_bp)


@app.route("/")
def inicio():
    return jsonify({
        "mensaje": "API Bienestar Familiar DIF funcionando correctamente"
    })


if __name__ == "__main__":
    app.run(debug=True)