import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'https://bienestar-dif-api.onrender.com';

const fechaActual = () => {
    const fecha = new Date();
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
};

function Seguimientos() {
    const navigate = useNavigate();

    const [seguimientos, setSeguimientos] = useState([]);
    const [solicitudes, setSolicitudes] = useState([]);
    const [idSolicitud, setIdSolicitud] = useState('');
    const [fecha, setFecha] = useState(fechaActual());
    const [observaciones, setObservaciones] = useState('');
    const [estado, setEstado] = useState('En proceso');
    const [idEditar, setIdEditar] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const estilos = {
        input: {
            width: '100%',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '4px',
            marginTop: '6px',
            boxSizing: 'border-box',
            fontFamily: 'Arial, sans-serif'
        },
        boton: {
            backgroundColor: '#800020',
            color: '#fff',
            border: 'none',
            padding: '10px 16px',
            borderRadius: '4px',
            cursor: 'pointer'
        },
        etiqueta: {
            display: 'block',
            fontWeight: 'bold',
            color: '#444',
            marginBottom: '12px'
        }
    };

    async function cargarDatos() {
        setCargando(true);
        setError('');

        try {
            const respuestaSeguimientos = await fetch(
                `${API_URL}/api/seguimientos`
            );
            const datosSeguimientos = await respuestaSeguimientos.json();

            if (!respuestaSeguimientos.ok) {
                throw new Error(
                    datosSeguimientos.message ||
                    'No se pudieron consultar los seguimientos.'
                );
            }

            const respuestaSolicitudes = await fetch(
                `${API_URL}/api/solicitudes`
            );
            const datosSolicitudes = await respuestaSolicitudes.json();

            if (!respuestaSolicitudes.ok) {
                throw new Error(
                    datosSolicitudes.message ||
                    'No se pudieron consultar las solicitudes.'
                );
            }

            setSeguimientos(datosSeguimientos);
            setSolicitudes(datosSolicitudes);
        } catch (err) {
            setError(
                err.message ||
                'No fue posible conectar con el servidor.'
            );
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarDatos();
    }, []);

    function limpiarFormulario() {
        setIdSolicitud('');
        setFecha(fechaActual());
        setObservaciones('');
        setEstado('En proceso');
        setIdEditar(null);
    }

    async function guardarSeguimiento(e) {
        e.preventDefault();
        setMensaje('');
        setError('');

        if (!idSolicitud || !fecha || !observaciones.trim() || !estado) {
            setError('Completa todos los campos antes de guardar.');
            return;
        }

        if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(observaciones)) {
            setError('Las observaciones deben contener texto.');
            return;
        }

        if (observaciones.trim().length > 2000) {
            setError('Las observaciones no deben superar los 2000 caracteres.');
            return;
        }

        const datos = {
            id_solicitud: Number(idSolicitud),
            fecha_seguimiento: fecha,
            observaciones: observaciones.trim(),
            estado
        };

        setGuardando(true);

        try {
            const url = idEditar
                ? `${API_URL}/api/seguimientos/${idEditar}`
                : `${API_URL}/api/seguimientos`;

            const respuesta = await fetch(url, {
                method: idEditar ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(datos)
            });

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo guardar el seguimiento.'
                );
            }

            setMensaje(resultado.message || 'Registro guardado correctamente.');
            limpiarFormulario();
            await cargarDatos();
        } catch (err) {
            setError(
                err.message ||
                'No fue posible conectar con el servidor.'
            );
        } finally {
            setGuardando(false);
        }
    }

    function editarSeguimiento(seguimiento) {
        setIdEditar(seguimiento.id_seguimiento);
        setIdSolicitud(String(seguimiento.id_solicitud));
        setFecha(String(seguimiento.fecha_seguimiento).slice(0, 10));
        setObservaciones(seguimiento.observaciones);
        setEstado(seguimiento.estado);
        setMensaje('');
        setError('');

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function eliminarSeguimiento(id) {
        const confirmar = window.confirm(
            '¿Estás seguro de que deseas eliminar este seguimiento?'
        );

        if (!confirmar) return;

        setMensaje('');
        setError('');

        try {
            const respuesta = await fetch(
                `${API_URL}/api/seguimientos/${id}`,
                { method: 'DELETE' }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.message || 'No se pudo eliminar el seguimiento.'
                );
            }

            if (idEditar === id) {
                limpiarFormulario();
            }

            setMensaje(resultado.message || 'Seguimiento eliminado correctamente.');
            await cargarDatos();
        } catch (err) {
            setError(
                err.message ||
                'No fue posible conectar con el servidor.'
            );
        }
    }

    return (
        <div style={{
            fontFamily: 'Arial, sans-serif',
            minHeight: '100vh',
            backgroundColor: '#f4f6f8',
            color: '#333'
        }}>
            <header style={{
                backgroundColor: '#800020',
                color: '#fff',
                padding: '20px 30px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
            }}>
                <div>
                    <h1 style={{ margin: '0 0 6px', fontSize: '25px' }}>
                        Sistema Bienestar Familiar
                    </h1>
                    <p style={{ margin: 0, fontSize: '14px' }}>
                        DIF de Cuautitlán
                    </p>
                </div>

                <button
                    onClick={() => navigate('/dashboard')}
                    style={{
                        backgroundColor: '#fff',
                        color: '#800020',
                        border: 'none',
                        padding: '10px 16px',
                        borderRadius: '5px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                    }}
                >
                    Volver al inicio
                </button>
            </header>

            <main style={{
                maxWidth: '1200px',
                margin: '0 auto',
                padding: '30px'
            }}>
                <h2 style={{ color: '#800020' }}>
                    Seguimientos de solicitudes
                </h2>

                <p style={{ color: '#555', lineHeight: '1.6' }}>
                    Registra las observaciones y el estado de avance de cada
                    solicitud de apoyo.
                </p>

                {mensaje && (
                    <p role="status" style={{
                        backgroundColor: '#e8f5e9',
                        color: '#216e39',
                        padding: '12px',
                        borderRadius: '4px'
                    }}>
                        {mensaje}
                    </p>
                )}

                {error && (
                    <p role="alert" style={{
                        backgroundColor: '#fdeaea',
                        color: '#a00020',
                        padding: '12px',
                        borderRadius: '4px'
                    }}>
                        {error}
                    </p>
                )}

                <section style={{
                    backgroundColor: '#fff',
                    padding: '25px',
                    borderRadius: '6px',
                    borderLeft: '5px solid #800020',
                    marginBottom: '30px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                }}>
                    <h3 style={{ color: '#800020', marginTop: 0 }}>
                        {idEditar ? 'Editar seguimiento' : 'Registrar seguimiento'}
                    </h3>

                    <form onSubmit={guardarSeguimiento}>
                        <label style={estilos.etiqueta}>
                            Solicitud relacionada
                            <select
                                value={idSolicitud}
                                onChange={(e) => setIdSolicitud(e.target.value)}
                                style={estilos.input}
                                required
                            >
                                <option value="">Selecciona una solicitud</option>

                                {solicitudes.map((solicitud) => (
                                    <option
                                        key={solicitud.id_solicitud}
                                        value={solicitud.id_solicitud}
                                    >
                                       Folio de solicitud: {solicitud.id_solicitud}
                                       {' - '}
                                       {solicitud.beneficiario || 'Beneficiario'}
                                       {' - '}
                                       {solicitud.tipo_apoyo}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label style={estilos.etiqueta}>
                            Fecha del seguimiento
                            <input
                              type="date"
                              value={fecha}
                               min={fechaActual()}
                               onChange={(e) => setFecha(e.target.value)}
                             style={estilos.input}
                              required
                            />
                        </label>

                        <label style={estilos.etiqueta}>
                            Observaciones
                            <textarea
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                placeholder="Describe los avances o las observaciones..."
                                maxLength={2000}
                                rows={4}
                                style={{
                                    ...estilos.input,
                                    resize: 'vertical'
                                }}
                                required
                            />
                        </label>

                        <label style={estilos.etiqueta}>
                            Estado del seguimiento
                            <select
                                value={estado}
                                onChange={(e) => setEstado(e.target.value)}
                                style={estilos.input}
                                required
                            >
                                <option value="Pendiente">Pendiente</option>
                                <option value="En proceso">En proceso</option>
                                <option value="Realizado">Realizado</option>
                                <option value="Cancelado">Cancelado</option>
                            </select>
                        </label>

                        <div style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap',
                            marginTop: '20px'
                        }}>
                            <button
                                type="submit"
                                disabled={guardando}
                                style={{
                                    ...estilos.boton,
                                    opacity: guardando ? 0.7 : 1
                                }}
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : idEditar
                                        ? 'Guardar cambios'
                                        : 'Registrar seguimiento'}
                            </button>

                            {idEditar && (
                                <button
                                    type="button"
                                    onClick={limpiarFormulario}
                                    style={{
                                        ...estilos.boton,
                                        backgroundColor: '#666'
                                    }}
                                >
                                    Cancelar edición
                                </button>
                            )}
                        </div>
                    </form>

                    {solicitudes.length === 0 && !cargando && (
                        <p style={{ color: '#8a5a00', marginBottom: 0 }}>
                            No hay solicitudes disponibles. Primero registra
                            una solicitud para poder asociarle un seguimiento.
                        </p>
                    )}
                </section>

                <section style={{
                    backgroundColor: '#fff',
                    padding: '25px',
                    borderRadius: '6px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                }}>
                    <h3 style={{ color: '#800020', marginTop: 0 }}>
                        Seguimientos registrados
                    </h3>

                    {cargando ? (
                        <p>Cargando registros...</p>
                    ) : seguimientos.length === 0 ? (
                        <p>No hay seguimientos registrados todavía.</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{
                                width: '100%',
                                borderCollapse: 'collapse',
                                minWidth: '850px'
                            }}>
                                <thead>
                                    <tr style={{
                                        backgroundColor: '#800020',
                                        color: '#fff',
                                        textAlign: 'left'
                                    }}>
                                        {[
                                            'Folio de seguimiento',
                                            'Folio de solicitud',
                                            'Beneficiario',
                                            'Fecha',
                                            'Observaciones',
                                            'Estado',
                                            'Acciones'
                                        ].map((titulo) => (
                                            <th key={titulo} style={{
                                                padding: '12px',
                                                border: '1px solid #ddd'
                                            }}>
                                                {titulo}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {seguimientos.map((seg) => (
                                        <tr key={seg.id_seguimiento}>
                                            <td style={celda}>
                                                {seg.id_seguimiento}
                                            </td>
                                           <td style={celda}>
                                                 Folio: {seg.id_solicitud} - {seg.tipo_apoyo}
                                            </td>
                                            <td style={celda}>
                                                {seg.beneficiario}
                                            </td>
                                            <td style={celda}>
                                                {String(seg.fecha_seguimiento).slice(0, 10)}
                                            </td>
                                            <td style={{
                                                ...celda,
                                                minWidth: '180px',
                                                whiteSpace: 'pre-wrap'
                                            }}>
                                                {seg.observaciones}
                                            </td>
                                            <td style={celda}>
                                                {seg.estado}
                                            </td>
                                            <td style={{
                                                ...celda,
                                                minWidth: '155px'
                                            }}>
                                                <button
                                                    onClick={() => editarSeguimiento(seg)}
                                                    style={{
                                                        ...estilos.boton,
                                                        padding: '7px 10px',
                                                        marginRight: '6px',
                                                        marginBottom: '5px'
                                                    }}
                                                >
                                                    Editar
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        eliminarSeguimiento(seg.id_seguimiento)
                                                    }
                                                    style={{
                                                        ...estilos.boton,
                                                        backgroundColor: '#a83232',
                                                        padding: '7px 10px'
                                                    }}
                                                >
                                                    Eliminar
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <footer style={{
                    textAlign: 'center',
                    color: '#666',
                    fontSize: '13px',
                    borderTop: '1px solid #ddd',
                    paddingTop: '20px',
                    marginTop: '35px'
                }}>
                    Sistema Bienestar Familiar — DIF de Cuautitlán
                </footer>
            </main>
        </div>
    );
}

const celda = {
    padding: '11px',
    border: '1px solid #ddd',
    verticalAlign: 'top',
    fontSize: '14px'
};

export default Seguimientos;