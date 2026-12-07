import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'https://bienestar-dif-api.onrender.com';

function Usuarios() {
    const navigate = useNavigate();

    const [usuarios, setUsuarios] = useState([]);
    const [id, setId] = useState(null);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [rol, setRol] = useState('Empleado');

    // Cambio de contraseña propia
    const [mostrarCambioPropio, setMostrarCambioPropio] = useState(false);
    const [passwordActual, setPasswordActual] = useState('');
    const [passwordNueva, setPasswordNueva] = useState('');
    const [confirmarPassword, setConfirmarPassword] = useState('');

    // Restablecimiento de contraseña de otro usuario
    const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
    const [passwordAdmin, setPasswordAdmin] = useState('');
    const [passwordRestablecer, setPasswordRestablecer] = useState('');
    const [confirmarRestablecer, setConfirmarRestablecer] = useState('');

    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const [verificandoSesion, setVerificandoSesion] = useState(true);

    // Comprobar el usuario de la sesión
    const [usuarioSesion] = useState(() => {
        try {
            return JSON.parse(sessionStorage.getItem('usuarioDIF'));
        } catch {
            return null;
        }
    });

    const esAdministrador =
        usuarioSesion?.rol === 'Administrador' &&
        !!sessionStorage.getItem('tokenDIF');

    // Obtener encabezados y token
    function obtenerHeaders(json = false) {
        const headers = {
            Authorization: `Bearer ${sessionStorage.getItem('tokenDIF')}`
        };

        if (json) {
            headers['Content-Type'] = 'application/json';
        }

        return headers;
    }

    // Verificar sesión
    useEffect(() => {
        const token = sessionStorage.getItem('tokenDIF');

        if (!token || !usuarioSesion) {
            navigate('/', { replace: true });
            return;
        }

        setVerificandoSesion(false);

        if (usuarioSesion.rol === 'Administrador') {
            cargarUsuarios();
        }
    }, []);

    // Consultar usuarios
    async function cargarUsuarios() {
        try {
            const respuesta = await fetch(`${API_URL}/api/usuarios`, {
                headers: obtenerHeaders()
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.message || 'No se pudieron cargar los usuarios.'
                );
            }

            setUsuarios(
                Array.isArray(datos) ? datos : datos.usuarios || []
            );

            setError('');

        } catch (err) {
            setError(err.message || 'Error al conectar con el servidor.');
        }
    }

    // Limpiar formulario de usuarios
    function limpiarFormulario() {
        setId(null);
        setUsername('');
        setPassword('');
        setRol('Empleado');
    }

    // Seleccionar usuario para editar
    function seleccionarUsuario(usuario) {
        setId(usuario.id);
        setUsername(usuario.username);
        setPassword('');
        setRol(usuario.rol || 'Empleado');

        setMensaje('');
        setError('');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Registrar o actualizar usuario
    async function guardarUsuario(e) {
        e.preventDefault();

        setMensaje('');
        setError('');

        if (!username.trim()) {
            setError('Escribe el nombre de usuario.');
            return;
        }

        if (id === null && !password.trim()) {
            setError('Escribe una contraseña para el nuevo usuario.');
            return;
        }

        if (id === null && password.length < 8) {
            setError('La contraseña debe tener al menos 8 caracteres.');
            return;
        }

        const datos = {
            username: username.trim(),
            rol: rol
        };

        if (id === null) {
            datos.password = password;
        }

        setCargando(true);

        try {
            const respuesta = await fetch(
                id === null
                    ? `${API_URL}/api/usuarios`
                    : `${API_URL}/api/usuarios/${id}`,
                {
                    method: id === null ? 'POST' : 'PUT',
                    headers: obtenerHeaders(true),
                    body: JSON.stringify(datos)
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo guardar el usuario.'
                );
            }

            setMensaje(
                resultado.message ||
                (id === null
                    ? 'Usuario registrado correctamente.'
                    : 'Usuario actualizado correctamente.')
            );

            limpiarFormulario();
            await cargarUsuarios();

        } catch (err) {
            setError(err.message || 'Error al guardar el usuario.');
        } finally {
            setCargando(false);
        }
    }

    // Abrir formulario para cambiar la contraseña propia
    function abrirCambioPropio() {
        setMostrarCambioPropio(!mostrarCambioPropio);

        setPasswordActual('');
        setPasswordNueva('');
        setConfirmarPassword('');

        setMensaje('');
        setError('');
    }

    // Cambiar la contraseña de la cuenta actual
    async function cambiarMiPassword(e) {
        e.preventDefault();

        setMensaje('');
        setError('');

        if (!passwordActual || !passwordNueva || !confirmarPassword) {
            setError('Completa todos los campos de contraseña.');
            return;
        }

        if (passwordNueva.length < 8) {
            setError('La nueva contraseña debe tener al menos 8 caracteres.');
            return;
        }

        if (passwordNueva !== confirmarPassword) {
            setError('Las contraseñas nuevas no coinciden.');
            return;
        }

        if (passwordActual === passwordNueva) {
            setError('La nueva contraseña debe ser diferente a la actual.');
            return;
        }

        setCargando(true);

        try {
            const respuesta = await fetch(
                `${API_URL}/api/usuarios/cambiar-password`,
                {
                    method: 'POST',
                    headers: obtenerHeaders(true),
                    body: JSON.stringify({
                        password_actual: passwordActual,
                        password_nueva: passwordNueva
                    })
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo cambiar la contraseña.'
                );
            }

            setMensaje(
                resultado.message || 'Tu contraseña se cambió correctamente.'
            );

            setPasswordActual('');
            setPasswordNueva('');
            setConfirmarPassword('');
            setMostrarCambioPropio(false);

        } catch (err) {
            setError(err.message || 'Error al cambiar la contraseña.');
        } finally {
            setCargando(false);
        }
    }

    // Abrir formulario para restablecer la contraseña de otro usuario
    function abrirRestablecerPassword(usuario) {
        setUsuarioSeleccionado(usuario);

        setPasswordAdmin('');
        setPasswordRestablecer('');
        setConfirmarRestablecer('');

        setMensaje('');
        setError('');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Cancelar restablecimiento
    function cancelarRestablecimiento() {
        setUsuarioSeleccionado(null);

        setPasswordAdmin('');
        setPasswordRestablecer('');
        setConfirmarRestablecer('');

        setError('');
        setMensaje('');
    }

    // Confirmar restablecimiento de contraseña
    async function restablecerPassword(e) {
        e.preventDefault();

        setMensaje('');
        setError('');

        if (
            !passwordAdmin ||
            !passwordRestablecer ||
            !confirmarRestablecer
        ) {
            setError('Completa todos los campos del formulario.');
            return;
        }

        if (passwordRestablecer.length < 8) {
            setError('La nueva contraseña debe tener al menos 8 caracteres.');
            return;
        }

        if (passwordRestablecer !== confirmarRestablecer) {
            setError('Las nuevas contraseñas no coinciden.');
            return;
        }

        setCargando(true);

        try {
            const respuesta = await fetch(
                `${API_URL}/api/usuarios/${usuarioSeleccionado.id}/restablecer-password`,
                {
                    method: 'POST',
                    headers: obtenerHeaders(true),
                    body: JSON.stringify({
                        password_actual: passwordAdmin,
                        password: passwordRestablecer
                    })
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message ||
                    'No se pudo restablecer la contraseña.'
                );
            }

            setMensaje(
                resultado.message ||
                'La contraseña se restableció correctamente.'
            );

            cancelarRestablecimiento();

        } catch (err) {
            setError(
                err.message || 'Error al restablecer la contraseña.'
            );
        } finally {
            setCargando(false);
        }
    }

    // Eliminar usuario
    async function eliminarUsuario(usuario) {
        const confirmar = window.confirm(
            `¿Seguro que deseas eliminar al usuario "${usuario.username}"?`
        );

        if (!confirmar) return;

        setMensaje('');
        setError('');
        setCargando(true);

        try {
            const respuesta = await fetch(
                `${API_URL}/api/usuarios/${usuario.id}`,
                {
                    method: 'DELETE',
                    headers: obtenerHeaders()
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo eliminar el usuario.'
                );
            }

            setMensaje(
                resultado.message || 'Usuario eliminado correctamente.'
            );

            if (id === usuario.id) {
                limpiarFormulario();
            }

            await cargarUsuarios();

        } catch (err) {
            setError(err.message || 'Error al eliminar el usuario.');
        } finally {
            setCargando(false);
        }
    }

    // Estilos
    const tarjeta = {
        backgroundColor: '#fff',
        padding: '25px',
        borderRadius: '6px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
        marginBottom: '25px'
    };

    const boton = {
        backgroundColor: '#800020',
        color: '#fff',
        border: 'none',
        padding: '10px 15px',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: 'bold'
    };

    const campo = {
        display: 'block',
        width: '100%',
        padding: '10px',
        marginTop: '7px',
        border: '1px solid #ccc',
        borderRadius: '4px',
        boxSizing: 'border-box',
        fontSize: '14px'
    };

    const celda = {
        padding: '12px',
        border: '1px solid #ddd',
        textAlign: 'left',
        verticalAlign: 'top'
    };

    if (verificandoSesion) {
        return null;
    }

    return (
        <div
            style={{
                fontFamily: 'Arial, sans-serif',
                minHeight: '100vh',
                backgroundColor: '#f4f6f8',
                color: '#333'
            }}
        >
            <header
                style={{
                    backgroundColor: '#800020',
                    color: '#fff',
                    padding: '20px 30px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                }}
            >
                <div>
                    <h1 style={{ margin: '0 0 6px', fontSize: '25px' }}>
                        Sistema Bienestar Familiar
                    </h1>

                    <p style={{ margin: 0, fontSize: '14px' }}>
                        DIF de Cuautitlán
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    style={{
                        ...boton,
                        backgroundColor: '#fff',
                        color: '#800020'
                    }}
                >
                    Volver al inicio
                </button>
            </header>

            <main
                style={{
                    maxWidth: '1200px',
                    margin: '0 auto',
                    padding: '30px'
                }}
            >
                <h2 style={{ color: '#800020', marginTop: 0 }}>
                    Gestión de usuarios
                </h2>

                <p style={{ color: '#555', lineHeight: '1.6' }}>
                    Administra la seguridad de tu cuenta y, si tienes permisos
                    de Administrador, gestiona las demás cuentas del sistema.
                </p>

                {mensaje && (
                    <div
                        role="status"
                        style={{
                            padding: '12px',
                            borderRadius: '4px',
                            backgroundColor: '#e8f5e9',
                            color: '#256029',
                            margin: '20px 0'
                        }}
                    >
                        {mensaje}
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        style={{
                            padding: '12px',
                            borderRadius: '4px',
                            backgroundColor: '#fdeaea',
                            color: '#a00020',
                            margin: '20px 0'
                        }}
                    >
                        {error}
                    </div>
                )}

                {/* Botón para cambiar la contraseña propia */}
                <section style={tarjeta}>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px'
                        }}
                    >
                        <div>
                            <h3 style={{ color: '#800020', margin: 0 }}>
                                Seguridad de mi cuenta
                            </h3>

                            <p style={{ color: '#555', marginBottom: 0 }}>
                                Cambia tu contraseña cuando lo necesites.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={abrirCambioPropio}
                            style={boton}
                        >
                            {mostrarCambioPropio
                                ? 'Cancelar'
                                : 'Cambiar mi contraseña'}
                        </button>
                    </div>

                    {mostrarCambioPropio && (
                        <form
                            onSubmit={cambiarMiPassword}
                            style={{
                                display: 'grid',
                                gridTemplateColumns:
                                    'repeat(auto-fit, minmax(220px, 1fr))',
                                gap: '18px',
                                alignItems: 'end',
                                marginTop: '25px'
                            }}
                        >
                            <label style={{ fontWeight: 'bold' }}>
                                Contraseña actual
                                <input
                                    type="password"
                                    value={passwordActual}
                                    onChange={(e) =>
                                        setPasswordActual(e.target.value)
                                    }
                                    placeholder="Escribe tu contraseña actual"
                                    required
                                    style={campo}
                                />
                            </label>

                            <label style={{ fontWeight: 'bold' }}>
                                Nueva contraseña
                                <input
                                    type="password"
                                    value={passwordNueva}
                                    onChange={(e) =>
                                        setPasswordNueva(e.target.value)
                                    }
                                    placeholder="Mínimo 8 caracteres"
                                    minLength={8}
                                    required
                                    style={campo}
                                />
                            </label>

                            <label style={{ fontWeight: 'bold' }}>
                                Confirmar nueva contraseña
                                <input
                                    type="password"
                                    value={confirmarPassword}
                                    onChange={(e) =>
                                        setConfirmarPassword(e.target.value)
                                    }
                                    placeholder="Repite la nueva contraseña"
                                    minLength={8}
                                    required
                                    style={campo}
                                />
                            </label>

                            <button
                                type="submit"
                                disabled={cargando}
                                style={{
                                    ...boton,
                                    opacity: cargando ? 0.6 : 1
                                }}
                            >
                                {cargando ? 'Cambiando...' : 'Guardar contraseña'}
                            </button>
                        </form>
                    )}
                </section>

                {/* Gestión de usuarios: solo administrador */}
                {esAdministrador && (
                    <>
                        {/* Formulario para restablecer contraseña */}
                        {usuarioSeleccionado && (
                            <section style={tarjeta}>
                                <h3 style={{ color: '#800020', marginTop: 0 }}>
                                    Restablecer contraseña
                                </h3>

                                <p style={{ color: '#555', lineHeight: '1.6' }}>
                                    Estás cambiando la contraseña de la cuenta:
                                    {' '}
                                    <strong>
                                        {usuarioSeleccionado.username}
                                    </strong>
                                </p>

                                <p style={{ color: '#555', lineHeight: '1.6' }}>
                                    Para continuar, confirma tu contraseña
                                    actual de Administrador.
                                </p>

                                <form
                                    onSubmit={restablecerPassword}
                                    style={{
                                        display: 'grid',
                                        gridTemplateColumns:
                                            'repeat(auto-fit, minmax(220px, 1fr))',
                                        gap: '18px',
                                        alignItems: 'end'
                                    }}
                                >
                                    <label style={{ fontWeight: 'bold' }}>
                                        Tu contraseña actual
                                        <input
                                            type="password"
                                            value={passwordAdmin}
                                            onChange={(e) =>
                                                setPasswordAdmin(e.target.value)
                                            }
                                            placeholder="Contraseña del administrador"
                                            required
                                            style={campo}
                                        />
                                    </label>

                                    <label style={{ fontWeight: 'bold' }}>
                                        Nueva contraseña
                                        <input
                                            type="password"
                                            value={passwordRestablecer}
                                            onChange={(e) =>
                                                setPasswordRestablecer(e.target.value)
                                            }
                                            placeholder="Mínimo 8 caracteres"
                                            minLength={8}
                                            required
                                            style={campo}
                                        />
                                    </label>

                                    <label style={{ fontWeight: 'bold' }}>
                                        Confirmar nueva contraseña
                                        <input
                                            type="password"
                                            value={confirmarRestablecer}
                                            onChange={(e) =>
                                                setConfirmarRestablecer(e.target.value)
                                            }
                                            placeholder="Repite la nueva contraseña"
                                            minLength={8}
                                            required
                                            style={campo}
                                        />
                                    </label>

                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: '10px',
                                            flexWrap: 'wrap'
                                        }}
                                    >
                                        <button
                                            type="submit"
                                            disabled={cargando}
                                            style={{
                                                ...boton,
                                                opacity: cargando ? 0.6 : 1
                                            }}
                                        >
                                            {cargando
                                                ? 'Restableciendo...'
                                                : 'Confirmar cambio'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={cancelarRestablecimiento}
                                            disabled={cargando}
                                            style={{
                                                ...boton,
                                                backgroundColor: '#777'
                                            }}
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                </form>
                            </section>
                        )}

                        {/* Formulario de registro y edición */}
                        <section style={tarjeta}>
                            <h3 style={{ color: '#800020', marginTop: 0 }}>
                                {id === null
                                    ? 'Registrar usuario'
                                    : 'Editar usuario'}
                            </h3>

                            <form
                                onSubmit={guardarUsuario}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns:
                                        'repeat(auto-fit, minmax(230px, 1fr))',
                                    gap: '18px',
                                    alignItems: 'end'
                                }}
                            >
                                <label style={{ fontWeight: 'bold' }}>
                                    Nombre de usuario
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) =>
                                            setUsername(e.target.value)
                                        }
                                        placeholder="Escribe el nombre de usuario"
                                        maxLength={50}
                                        required
                                        style={campo}
                                    />
                                </label>

                                {id === null && (
                                    <label style={{ fontWeight: 'bold' }}>
                                        Contraseña
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) =>
                                                setPassword(e.target.value)
                                            }
                                            placeholder="Escribe una contraseña"
                                            minLength={8}
                                            required
                                            style={campo}
                                        />
                                    </label>
                                )}

                                <label style={{ fontWeight: 'bold' }}>
                                    Rol del usuario
                                    <select
                                        value={rol}
                                        onChange={(e) =>
                                            setRol(e.target.value)
                                        }
                                        style={campo}
                                        required
                                    >
                                        <option value="Administrador">
                                            Administrador
                                        </option>
                                        <option value="Empleado">
                                            Empleado
                                        </option>
                                        <option value="Consulta">
                                            Consulta
                                        </option>
                                    </select>
                                </label>

                                <div
                                    style={{
                                        display: 'flex',
                                        gap: '10px',
                                        flexWrap: 'wrap'
                                    }}
                                >
                                    <button
                                        type="submit"
                                        disabled={cargando}
                                        style={{
                                            ...boton,
                                            opacity: cargando ? 0.6 : 1
                                        }}
                                    >
                                        {cargando
                                            ? 'Guardando...'
                                            : id === null
                                                ? 'Registrar'
                                                : 'Guardar cambios'}
                                    </button>

                                    {id !== null && (
                                        <button
                                            type="button"
                                            onClick={limpiarFormulario}
                                            style={{
                                                ...boton,
                                                backgroundColor: '#e5e5e5',
                                                color: '#333'
                                            }}
                                        >
                                            Cancelar
                                        </button>
                                    )}
                                </div>
                            </form>
                        </section>

                        {/* Tabla de usuarios */}
                        <section style={tarjeta}>
                            <h3 style={{ color: '#800020', marginTop: 0 }}>
                                Usuarios registrados
                            </h3>

                            <div style={{ overflowX: 'auto' }}>
                                <table
                                    style={{
                                        width: '100%',
                                        borderCollapse: 'collapse',
                                        minWidth: '750px'
                                    }}
                                >
                                    <thead>
                                        <tr
                                            style={{
                                                backgroundColor: '#800020',
                                                color: '#fff'
                                            }}
                                        >
                                            <th style={celda}>ID</th>
                                            <th style={celda}>
                                                Nombre de usuario
                                            </th>
                                            <th style={celda}>Rol</th>
                                            <th style={celda}>Acciones</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {usuarios.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan="4"
                                                    style={{
                                                        ...celda,
                                                        textAlign: 'center',
                                                        color: '#666'
                                                    }}
                                                >
                                                    No hay usuarios para mostrar.
                                                </td>
                                            </tr>
                                        ) : (
                                            usuarios.map((usuario) => (
                                                <tr key={usuario.id}>
                                                    <td style={celda}>
                                                        {usuario.id}
                                                    </td>

                                                    <td style={celda}>
                                                        {usuario.username}
                                                    </td>

                                                    <td style={celda}>
                                                        {usuario.rol || 'Empleado'}
                                                    </td>

                                                    <td style={celda}>
                                                        <div
                                                            style={{
                                                                display: 'flex',
                                                                gap: '8px',
                                                                flexWrap: 'wrap'
                                                            }}
                                                        >
                                                            <button
                                                                type="button"
                                                                disabled={cargando}
                                                                onClick={() =>
                                                                    seleccionarUsuario(usuario)
                                                                }
                                                                style={{
                                                                    ...boton,
                                                                    backgroundColor: '#eee',
                                                                    color: '#333'
                                                                }}
                                                            >
                                                                Editar
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={cargando}
                                                                onClick={() =>
                                                                    abrirRestablecerPassword(usuario)
                                                                }
                                                                style={{
                                                                    ...boton,
                                                                    backgroundColor: '#555'
                                                                }}
                                                            >
                                                                Restablecer contraseña
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={cargando}
                                                                onClick={() =>
                                                                    eliminarUsuario(usuario)
                                                                }
                                                                style={boton}
                                                            >
                                                                Eliminar
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                )}

                <footer
                    style={{
                        textAlign: 'center',
                        color: '#666',
                        fontSize: '13px',
                        borderTop: '1px solid #ddd',
                        paddingTop: '20px',
                        marginTop: '35px'
                    }}
                >
                    Sistema Bienestar Familiar — DIF de Cuautitlán
                </footer>
            </main>
        </div>
    );
}

export default Usuarios;