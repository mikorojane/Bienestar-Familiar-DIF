import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setMensaje('');
    setError(false);
    setCargando(true);

  try {
  const respuesta = await axios.post(
    'https://bienestar-dif-api.onrender.com/api/login',
    {
      username: username,
      password: password
    }
  );

      if (respuesta.data.success) {
        sessionStorage.setItem(
          'tokenDIF',
          respuesta.data.access_token
        );

        // Guardar los datos del usuario
        const usuario = {
          id: respuesta.data.id,
          username: respuesta.data.username,
          rol: respuesta.data.rol
        };

        sessionStorage.setItem(
          'usuarioDIF',
          JSON.stringify(usuario)
        );

        // Mantener la señal de sesión activa
        sessionStorage.setItem('sesionDIF', 'activa');

        setMensaje(`¡Bienvenido(a), ${respuesta.data.username}!`);

        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      }

    } catch (err) {
      setError(true);

      if (err.response && err.response.data) {
        setMensaje(err.response.data.message);
      } else {
        setMensaje('Error al conectar con el servidor de Bienestar DIF');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.titulo}>Unidad de Prevención de Bienestar Familiar DIF</h2>
        <h3 style={styles.subtitulo}>Inicio de Sesión</h3>

        {mensaje && (
          <div style={error ? styles.alertaError : styles.alertaExito}>
            {mensaje}
          </div>
        )}

        <form onSubmit={handleLogin} style={styles.formulario}>
          <div style={styles.grupo}>
            <label style={styles.label}>Usuario:</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej. admin_dif"
              required
              style={styles.input}
            />
          </div>

          <div style={styles.grupo}>
            <label style={styles.label}>Contraseña:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={styles.input}
            />
          </div>

          <button
            type="submit"
            style={{
              ...styles.boton,
              opacity: cargando ? 0.7 : 1,
              cursor: cargando ? 'not-allowed' : 'pointer'
            }}
            disabled={cargando}
          >
            {cargando ? 'Ingresando...' : 'Ingresar al Sistema'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f4f6f8',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    backgroundColor: '#ffffff',
    padding: '40px',
    borderRadius: '10px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
    width: '100%',
    maxWidth: '400px',
    textAlign: 'center'
  },
  titulo: {
    color: '#800020',
    fontSize: '20px',
    marginBottom: '8px'
  },
  subtitulo: {
    color: '#555555',
    fontSize: '16px',
    marginBottom: '24px'
  },
  formulario: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  grupo: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left'
  },
  label: {
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '6px',
    color: '#333'
  },
  input: {
    padding: '10px',
    borderRadius: '5px',
    border: '1px solid #ccc',
    fontSize: '14px'
  },
  boton: {
    padding: '12px',
    backgroundColor: '#800020',
    color: '#fff',
    border: 'none',
    borderRadius: '5px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: '10px'
  },
  alertaError: {
    padding: '10px',
    backgroundColor: '#f8d7da',
    color: '#721c24',
    borderRadius: '5px',
    marginBottom: '16px',
    fontSize: '14px'
  },
  alertaExito: {
    padding: '10px',
    backgroundColor: '#d4edda',
    color: '#155724',
    borderRadius: '5px',
    marginBottom: '16px',
    fontSize: '14px'
  }
};

export default Login;