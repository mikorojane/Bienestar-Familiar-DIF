import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_SOLICITUDES = 'https://bienestar-dif-api.onrender.com/api/solicitudes';
const API_BENEFICIARIOS = 'https://bienestar-dif-api.onrender.com/api/beneficiarios';
const obtenerFechaActual = () => {
    const hoy = new Date();

    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
};

const descripcionValida =
    /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.,;:()¿?¡!'"/-]+$/;

function Solicitudes() {
    const navigate = useNavigate();

    const [solicitudes, setSolicitudes] = useState([]);
    const [beneficiarios, setBeneficiarios] = useState([]);
    const [idBeneficiario, setIdBeneficiario] = useState('');
    const [tipoApoyo, setTipoApoyo] = useState('');
    const [fecha, setFecha] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [estado, setEstado] = useState('Pendiente');
    const [idEditar, setIdEditar] = useState(null);
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(true);

    const estilos = {
        pagina: {
            padding: '25px',
            fontFamily: 'Arial, sans-serif',
            color: '#333'
        },
        titulo: {
            color: '#800020',
            marginBottom: '20px'
        },
        formulario: {
            backgroundColor: '#f8f1f3',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '25px'
        },
        campo: {
            display: 'block',
            width: '100%',
            padding: '10px',
            marginTop: '6px',
            marginBottom: '15px',
            border: '1px solid #ccc',
            borderRadius: '5px',
            boxSizing: 'border-box'
        },
        boton: {
            backgroundColor: '#800020',
            color: 'white',
            border: 'none',
            padding: '10px 15px',
            borderRadius: '5px',
            cursor: 'pointer',
            marginRight: '8px',
            marginBottom: '5px'
        },
        tabla: {
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '15px'
        },
        celda: {
            border: '1px solid #ddd',
            padding: '10px',
            textAlign: 'left'
        },
        encabezado: {
            backgroundColor: '#800020',
            color: 'white',
            padding: '10px',
            textAlign: 'left'
        }
    };

    const cargarDatos = async () => {
        try {
            setCargando(true);

            const [respuestaSolicitudes, respuestaBeneficiarios] =
                await Promise.all([
                    axios.get(API_SOLICITUDES),
                    axios.get(API_BENEFICIARIOS)
                ]);

            const listaSolicitudes = respuestaSolicitudes.data;
            const listaBeneficiarios = respuestaBeneficiarios.data;

            setSolicitudes(
                Array.isArray(listaSolicitudes) ? listaSolicitudes : []
            );

            setBeneficiarios(
                Array.isArray(listaBeneficiarios)
                    ? listaBeneficiarios
                    : []
            );

            setMensaje('');
        } catch (error) {
            console.error('Error al cargar los datos:', error);

            setMensaje(
                'No se pudieron cargar los datos. Revisa que el servidor esté funcionando.'
            );
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarDatos();
    }, []);

    const limpiarFormulario = () => {
        setIdBeneficiario('');
        setTipoApoyo('');
        setFecha('');
        setDescripcion('');
        setEstado('Pendiente');
        setIdEditar(null);
    };

 const guardarSolicitud = async (e) => {
    e.preventDefault();
    setMensaje('');

    if (!idBeneficiario || !tipoApoyo || !fecha || !descripcion.trim()) {
        setMensaje('Completa todos los campos obligatorios.');
        return;
    }

    if (fecha < obtenerFechaActual()) {
        setMensaje('La fecha no puede ser anterior al día actual.');
        return;
    }

        const descripcionLimpia = descripcion.trim();

        if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(descripcionLimpia)) {
            setMensaje('La descripción debe contener letras.');
            return;
        }

        if (!descripcionValida.test(descripcionLimpia)) {
            setMensaje(
                'La descripción no puede contener números ni símbolos no permitidos.'
            );
            return;
        }

        if (descripcionLimpia.length > 500) {
            setMensaje('La descripción no puede superar los 500 caracteres.');
            return;
        }

        const datos = {
            id_beneficiario: Number(idBeneficiario),
            tipo_apoyo: tipoApoyo,
            fecha,
            descripcion: descripcionLimpia
        };

        try {
            if (idEditar === null) {
                await axios.post(API_SOLICITUDES, datos);
                setMensaje('Solicitud registrada correctamente.');
            } else {
                await axios.put(`${API_SOLICITUDES}/${idEditar}`, datos);
                setMensaje('Solicitud actualizada correctamente.');
            }

            limpiarFormulario();
            await cargarDatos();
        } catch (error) {
            console.error('Error al guardar la solicitud:', error);

            setMensaje(
                error.response?.data?.message ||
                'Ocurrió un error al guardar la solicitud.'
            );
        }
    };

    const editarSolicitud = (solicitud) => {
        setIdEditar(solicitud.id_solicitud);
        setIdBeneficiario(String(solicitud.id_beneficiario));
        setTipoApoyo(solicitud.tipo_apoyo);
        setFecha(String(solicitud.fecha).slice(0, 10));
        setDescripcion(solicitud.descripcion);
        setEstado(solicitud.estado);
        setMensaje('');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const borrarSolicitud = async (id) => {
        const confirmar = window.confirm(
            '¿Estás seguro de que deseas eliminar esta solicitud?'
        );

        if (!confirmar) return;

        try {
            await axios.delete(`${API_SOLICITUDES}/${id}`);

            if (Number(idEditar) === Number(id)) {
                limpiarFormulario();
            }

            setMensaje('Solicitud eliminada correctamente.');
            await cargarDatos();
        } catch (error) {
            console.error('Error al eliminar la solicitud:', error);

            setMensaje(
                error.response?.data?.message ||
                'No se pudo eliminar la solicitud.'
            );
        }
    };

    // Mostrar a TODOS los beneficiarios en el selector.
    // Python valida si pueden registrar una nueva solicitud activa.
    const beneficiariosDisponibles = beneficiarios;

    return (
        <div style={estilos.pagina}>
            <h1 style={estilos.titulo}>Gestión de Solicitudes</h1>

            <button
                type="button"
                style={estilos.boton}
                onClick={() => navigate('/dashboard')}
            >
                ← Volver
            </button>

            <form style={estilos.formulario} onSubmit={guardarSolicitud}>
                <h2 style={estilos.titulo}>
                    {idEditar === null
                        ? 'Registrar solicitud'
                        : 'Editar solicitud'}
                </h2>

                <label>Beneficiario:</label>

                <select
                    style={estilos.campo}
                    value={idBeneficiario}
                    onChange={(e) => setIdBeneficiario(e.target.value)}
                    required
                >
                    <option value="">Selecciona un beneficiario</option>

                    {beneficiariosDisponibles.map((beneficiario) => (
                        <option
                            key={beneficiario.id_beneficiario}
                            value={beneficiario.id_beneficiario}
                        >
                            {beneficiario.nombre}
                        </option>
                    ))}
                </select>

                <label>Tipo de apoyo:</label>

                <select
                    style={estilos.campo}
                    value={tipoApoyo}
                    onChange={(e) => setTipoApoyo(e.target.value)}
                    required
                >
                    <option value="">Selecciona el tipo de apoyo</option>
                    <option value="Alimentario">Alimentario</option>
                    <option value="Psicologico">Psicológico</option>
                    <option value="Medico">Médico</option>
                    <option value="Economico">Económico</option>
                    <option value="Asesoria">Asesoría</option>
                    <option value="Otro">Otro</option>
                </select>

                <label>Fecha:</label>

                <input
                    style={estilos.campo}
                    type="date"
                    value={fecha}
                    min={obtenerFechaActual()}
                    onChange={(e) => setFecha(e.target.value)}
                    required
                />

                <label>Descripción:</label>

                <textarea
                    style={estilos.campo}
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Describe el apoyo solicitado"
                    rows={3}
                    maxLength={500}
                    required
                />

                {idEditar === null ? (
                    <p>El estado inicial de la solicitud será Pendiente.</p>
                ) : (
                    <p>
                        Estado actual: <strong>{estado}</strong>.
                        Para cambiarlo, registra la atención en Seguimientos.
                    </p>
                )}

                <button type="submit" style={estilos.boton}>
                    {idEditar === null
                        ? 'Registrar solicitud'
                        : 'Guardar cambios'}
                </button>

                {idEditar !== null && (
                    <button
                        type="button"
                        style={{
                            ...estilos.boton,
                            backgroundColor: '#666'
                        }}
                        onClick={limpiarFormulario}
                    >
                        Cancelar edición
                    </button>
                )}
            </form>

            {mensaje && (
                <p role="status" aria-live="polite">
                    {mensaje}
                </p>
            )}

            <h2 style={estilos.titulo}>Solicitudes registradas</h2>

            {cargando ? (
                <p>Cargando solicitudes...</p>
            ) : solicitudes.length === 0 ? (
                <p>No hay solicitudes registradas.</p>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={estilos.tabla}>
                        <thead>
                            <tr>
                                <th style={estilos.encabezado}>
                                    Folio de solicitud
                                </th>
                                <th style={estilos.encabezado}>
                                    Beneficiario
                                </th>
                                <th style={estilos.encabezado}>
                                    Tipo de apoyo
                                </th>
                                <th style={estilos.encabezado}>Fecha</th>
                                <th style={estilos.encabezado}>
                                    Descripción
                                </th>
                                <th style={estilos.encabezado}>Estado</th>
                                <th style={estilos.encabezado}>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {solicitudes.map((solicitud) => (
                                <tr key={solicitud.id_solicitud}>
                                    <td style={estilos.celda}>
                                        {solicitud.id_solicitud}
                                    </td>
                                    <td style={estilos.celda}>
                                        {solicitud.beneficiario}
                                    </td>
                                    <td style={estilos.celda}>
                                        {solicitud.tipo_apoyo}
                                    </td>
                                    <td style={estilos.celda}>
                                        {String(solicitud.fecha).slice(0, 10)}
                                    </td>
                                    <td style={estilos.celda}>
                                        {solicitud.descripcion}
                                    </td>
                                    <td style={estilos.celda}>
                                        {solicitud.estado}
                                    </td>
                                    <td style={estilos.celda}>
                                        <button
                                            type="button"
                                            style={estilos.boton}
                                            onClick={() =>
                                                editarSolicitud(solicitud)
                                            }
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            style={{
                                                ...estilos.boton,
                                                backgroundColor: '#a52a2a'
                                            }}
                                            onClick={() =>
                                                borrarSolicitud(
                                                    solicitud.id_solicitud
                                                )
                                            }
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
        </div>
    );
}

export default Solicitudes;