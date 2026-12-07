import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'https://bienestar-dif-api.onrender.com';

const ESTADOS_SOLICITUD = [
    'Pendiente',
    'En proceso',
    'Atendida',
    'Cancelada'
];

function Reportes() {
    const navigate = useNavigate();

    const [beneficiarios, setBeneficiarios] = useState([]);
    const [solicitudes, setSolicitudes] = useState([]);
    const [seguimientos, setSeguimientos] = useState([]);

    const [busqueda, setBusqueda] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState('Todos');

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [recargar, setRecargar] = useState(0);

    // Consultar la información del sistema
    useEffect(() => {
        async function cargarReportes() {
            setCargando(true);
            setError('');

            try {
                const respuestas = await Promise.all([
                    fetch(`${API_URL}/api/beneficiarios`),
                    fetch(`${API_URL}/api/solicitudes`),
                    fetch(`${API_URL}/api/seguimientos`)
                ]);

                const [resBeneficiarios, resSolicitudes, resSeguimientos] =
                    respuestas;

                if (
                    !resBeneficiarios.ok ||
                    !resSolicitudes.ok ||
                    !resSeguimientos.ok
                ) {
                    throw new Error(
                        'No se pudo consultar toda la información del sistema.'
                    );
                }

                const [datosBeneficiarios, datosSolicitudes, datosSeguimientos] =
                    await Promise.all(
                        respuestas.map((respuesta) => respuesta.json())
                    );

                if (
                    !Array.isArray(datosBeneficiarios) ||
                    !Array.isArray(datosSolicitudes) ||
                    !Array.isArray(datosSeguimientos)
                ) {
                    throw new Error(
                        'El servidor no devolvió la información esperada.'
                    );
                }

                setBeneficiarios(datosBeneficiarios);
                setSolicitudes(datosSolicitudes);
                setSeguimientos(datosSeguimientos);
            } catch (err) {
                setError(
                    err.message ||
                    'No fue posible conectar con el servidor.'
                );
            } finally {
                setCargando(false);
            }
        }

        cargarReportes();
    }, [recargar]);

    // Obtener el nombre del beneficiario
    function obtenerBeneficiario(solicitud) {
        return (
            solicitud.beneficiario ||
            solicitud.nombre_beneficiario ||
            solicitud.nombre ||
            'Sin dato'
        );
    }

    // Buscar y filtrar solicitudes
    const solicitudesFiltradas = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return solicitudes.filter((solicitud) => {
            const datos = [
                solicitud.id_solicitud,
                obtenerBeneficiario(solicitud),
                solicitud.tipo_apoyo,
                solicitud.fecha,
                solicitud.descripcion,
                solicitud.estado
            ];

            const coincideTexto = datos.some((valor) =>
                String(valor ?? '').toLowerCase().includes(texto)
            );

            const coincideEstado =
                estadoFiltro === 'Todos' ||
                solicitud.estado === estadoFiltro;

            return coincideTexto && coincideEstado;
        });
    }, [solicitudes, busqueda, estadoFiltro]);

    // Contar solicitudes por estado
    const pendientes = solicitudes.filter(
        (solicitud) => solicitud.estado === 'Pendiente'
    ).length;

    const enProceso = solicitudes.filter(
        (solicitud) => solicitud.estado === 'En proceso'
    ).length;

    const atendidas = solicitudes.filter(
        (solicitud) => solicitud.estado === 'Atendida'
    ).length;

    const canceladas = solicitudes.filter(
        (solicitud) => solicitud.estado === 'Cancelada'
    ).length;

    // Exportar las solicitudes filtradas a CSV
    function exportarCSV() {
        if (solicitudesFiltradas.length === 0) {
            setError(
                'No hay solicitudes para exportar con los filtros actuales.'
            );
            return;
        }

        setError('');

        const columnas = [
            'Folio de solicitud',
            'Beneficiario',
            'Tipo de apoyo',
            'Fecha',
            'Descripcion',
            'Estado'
        ];

        const filas = solicitudesFiltradas.map((solicitud) => [
            solicitud.id_solicitud,
            obtenerBeneficiario(solicitud),
            solicitud.tipo_apoyo,
            String(solicitud.fecha ?? '').slice(0, 10),
            solicitud.descripcion,
            solicitud.estado
        ]);

        const escapar = (valor) =>
            `"${String(valor ?? '').replace(/"/g, '""')}"`;

        const contenido = [columnas, ...filas]
            .map((fila) => fila.map(escapar).join(','))
            .join('\r\n');

        const archivo = new Blob(
            ['\uFEFF' + contenido],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');

        enlace.href = url;
        enlace.download = 'reporte_solicitudes.csv';

        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();

        URL.revokeObjectURL(url);
    }

    // Estilos
    const tarjeta = {
        backgroundColor: '#fff',
        padding: '22px',
        borderRadius: '6px',
        borderTop: '4px solid #800020',
        boxShadow: '0 2px 6px rgba(0,0,0,0.07)'
    };

    const etiqueta = {
        color: '#666',
        fontSize: '14px',
        margin: '0 0 10px'
    };

    const boton = {
        backgroundColor: '#800020',
        color: '#fff',
        border: 'none',
        padding: '10px 15px',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '14px'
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
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px'
                    }}
                >
                    <h2 style={{ color: '#800020', margin: 0 }}>
                        Reportes y consultas
                    </h2>

                    <button
                        onClick={() => setRecargar((valor) => valor + 1)}
                        disabled={cargando}
                        style={{
                            ...boton,
                            opacity: cargando ? 0.6 : 1
                        }}
                    >
                        {cargando ? 'Cargando...' : 'Actualizar información'}
                    </button>
                </div>

                <p style={{ color: '#555', lineHeight: '1.6' }}>
                    Consulta los registros del sistema, revisa el resumen
                    de solicitudes y exporta los resultados.
                </p>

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

                {cargando ? (
                    <p>Cargando información...</p>
                ) : (
                    <>
                        {/* Resumen general */}
                        <section
                            style={{
                                display: 'grid',
                                gridTemplateColumns:
                                    'repeat(auto-fit, minmax(190px, 1fr))',
                                gap: '18px',
                                margin: '25px 0'
                            }}
                        >
                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Total de beneficiarios
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {beneficiarios.length}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Total de solicitudes
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {solicitudes.length}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Solicitudes pendientes
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {pendientes}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Solicitudes en proceso
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {enProceso}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Solicitudes atendidas
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {atendidas}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Solicitudes canceladas
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {canceladas}
                                </h2>
                            </article>

                            <article style={tarjeta}>
                                <p style={etiqueta}>
                                    Total de seguimientos
                                </p>
                                <h2 style={{
                                    color: '#800020',
                                    fontSize: '32px',
                                    margin: 0
                                }}>
                                    {seguimientos.length}
                                </h2>
                            </article>
                        </section>

                        {/* Consulta de solicitudes */}
                        <section
                            style={{
                                backgroundColor: '#fff',
                                padding: '25px',
                                borderRadius: '6px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                                marginBottom: '25px'
                            }}
                        >
                            <h3
                                style={{
                                    color: '#800020',
                                    marginTop: 0
                                }}
                            >
                                Consultar solicitudes
                            </h3>

                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns:
                                        'repeat(auto-fit, minmax(220px, 1fr))',
                                    gap: '15px',
                                    marginBottom: '20px'
                                }}
                            >
                                <label style={{ fontWeight: 'bold' }}>
                                    Buscar
                                    <input
                                        type="text"
                                        value={busqueda}
                                        onChange={(e) =>
                                            setBusqueda(e.target.value)
                                        }
                                        placeholder="Beneficiario, apoyo..."
                                        style={campo}
                                    />
                                </label>

                                <label style={{ fontWeight: 'bold' }}>
                                    Filtrar por estado
                                    <select
                                        value={estadoFiltro}
                                        onChange={(e) =>
                                            setEstadoFiltro(e.target.value)
                                        }
                                        style={campo}
                                    >
                                        <option value="Todos">Todos</option>

                                        {ESTADOS_SOLICITUD.map((estado) => (
                                            <option
                                                key={estado}
                                                value={estado}
                                            >
                                                {estado}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '12px',
                                    flexWrap: 'wrap',
                                    marginBottom: '18px'
                                }}
                            >
                                <span
                                    style={{
                                        color: '#555',
                                        fontSize: '14px'
                                    }}
                                >
                                    Resultados encontrados:{' '}
                                    {solicitudesFiltradas.length}
                                </span>

                                <button
                                    onClick={exportarCSV}
                                    style={boton}
                                >
                                    Exportar a Excel (CSV)
                                </button>
                            </div>

                            <div style={{ overflowX: 'auto' }}>
                                <table
                                    style={{
                                        width: '100%',
                                        borderCollapse: 'collapse',
                                        minWidth: '800px'
                                    }}
                                >
                                    <thead>
                                        <tr
                                            style={{
                                                backgroundColor: '#800020',
                                                color: '#fff'
                                            }}
                                        >
                                            <th style={celda}>
                                                Folio de solicitud
                                            </th>
                                            <th style={celda}>
                                                Beneficiario
                                            </th>
                                            <th style={celda}>
                                                Tipo de apoyo
                                            </th>
                                            <th style={celda}>Fecha</th>
                                            <th style={celda}>
                                                Descripción
                                            </th>
                                            <th style={celda}>Estado</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {solicitudesFiltradas.map(
                                            (solicitud) => (
                                                <tr
                                                    key={solicitud.id_solicitud}
                                                >
                                                    <td style={celda}>
                                                        {solicitud.id_solicitud}
                                                    </td>

                                                    <td style={celda}>
                                                        {obtenerBeneficiario(
                                                            solicitud
                                                        )}
                                                    </td>

                                                    <td style={celda}>
                                                        {solicitud.tipo_apoyo}
                                                    </td>

                                                    <td style={celda}>
                                                        {String(
                                                            solicitud.fecha ?? ''
                                                        ).slice(0, 10)}
                                                    </td>

                                                    <td style={celda}>
                                                        {solicitud.descripcion}
                                                    </td>

                                                    <td style={celda}>
                                                        {solicitud.estado}
                                                    </td>
                                                </tr>
                                            )
                                        )}

                                        {solicitudesFiltradas.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan="6"
                                                    style={{
                                                        ...celda,
                                                        textAlign: 'center',
                                                        color: '#666'
                                                    }}
                                                >
                                                    No se encontraron solicitudes.
                                                </td>
                                            </tr>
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

export default Reportes;