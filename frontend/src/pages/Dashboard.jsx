
import React from 'react';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
    const navigate = useNavigate();

    return (
        <div style={{
            fontFamily: 'Arial, sans-serif',
            minHeight: '100vh',
            backgroundColor: '#f4f6f8'
        }}>

            <header style={{
                backgroundColor: '#800020',
                color: '#fff',
                padding: '20px 30px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '15px'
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
                    onClick={() => {
                        sessionStorage.removeItem('sesionDIF');
                        navigate('/');
                    }}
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
                    Cerrar sesión
                </button>
            </header>

            <main style={{
                padding: '35px',
                maxWidth: '1200px',
                margin: '0 auto'
            }}>

                <section style={{
                    backgroundColor: '#fff',
                    padding: '30px',
                    borderLeft: '5px solid #800020',
                    borderRadius: '5px',
                    marginBottom: '30px'
                }}>
                    <h2 style={{ color: '#800020', marginTop: 0 }}>
                        Bienvenido al sistema
                    </h2>

                    <p style={{ lineHeight: '1.7', color: '#444' }}>
                        Desde este panel podrás acceder a los módulos
                        del Sistema Bienestar Familiar del DIF de
                        Cuautitlán y consultar la información registrada.
                    </p>
                </section>

                <h2 style={{ color: '#800020' }}>
                    Panel principal
                </h2>

                <p style={{ color: '#555', marginBottom: '25px' }}>
                    Selecciona una opción para continuar.
                </p>

                <section style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '20px'
                }}>

                    {/* TARJETA DE BENEFICIARIOS */}
                    <article style={estiloTarjeta}>
                        <h3 style={estiloTitulo}>Beneficiarios</h3>

                        <p style={estiloTexto}>
                            Consulta y administra los registros de las
                            personas atendidas por el sistema.
                        </p>

                        <button
                            onClick={() => navigate('/beneficiarios')}
                            style={estiloBoton}
                        >
                            Entrar al módulo
                        </button>
                    </article>

                    {/* TARJETA DE SOLICITUDES */}
                    <article style={estiloTarjeta}>
                        <h3 style={estiloTitulo}>Solicitudes de apoyo</h3>

                        <p style={estiloTexto}>
                            Registra y consulta las solicitudes de apoyo
                            que se gestionen dentro del sistema.
                        </p>

                        <button
                            onClick={() => navigate('/solicitudes')}
                            style={estiloBoton}
                        >
                            Entrar al módulo
                        </button>
                    </article>

                    {/* TARJETA DE SEGUIMIENTOS */}
                    <article style={estiloTarjeta}>
                        <h3 style={estiloTitulo}>Seguimientos</h3>

                        <p style={estiloTexto}>
                            Registra los avances y las observaciones
                            relacionadas con las solicitudes de apoyo.
                        </p>

                        <button
                            onClick={() => navigate('/seguimientos')}
                            style={estiloBoton}
                        >
                            Entrar al módulo
                        </button>
                    </article>

                    {/* TARJETA DE REPORTES */}
                    <article style={estiloTarjeta}>
                        <h3 style={estiloTitulo}>Reportes</h3>

                        <p style={estiloTexto}>
                            Consulta la información registrada y revisa
                            los totales de beneficiarios, solicitudes
                            y seguimientos.
                        </p>

                        <button
                            onClick={() => navigate('/reportes')}
                            style={estiloBoton}
                        >
                            Entrar al módulo
                        </button>
                    </article>

                    {/* NUEVA TARJETA DE USUARIOS */}
                    <article style={estiloTarjeta}>
                        <h3 style={estiloTitulo}>Gestión de usuarios</h3>

                        <p style={estiloTexto}>
                            Registra, consulta, modifica y elimina las
                            cuentas de acceso al Sistema Bienestar Familiar.
                        </p>

                        <button
                            onClick={() => navigate('/usuarios')}
                            style={estiloBoton}
                        >
                            Entrar al módulo
                        </button>
                    </article>

                </section>

                <footer style={{
                    marginTop: '45px',
                    padding: '20px 0',
                    borderTop: '1px solid #ddd',
                    color: '#666',
                    fontSize: '13px',
                    textAlign: 'center'
                }}>
                    Sistema Bienestar Familiar — DIF de Cuautitlán
                </footer>

            </main>
        </div>
    );
}

const estiloTarjeta = {
    backgroundColor: '#fff',
    padding: '25px',
    borderRadius: '6px',
    borderTop: '4px solid #800020',
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
};

const estiloTitulo = {
    color: '#800020'
};

const estiloTexto = {
    color: '#555',
    lineHeight: '1.6',
    marginBottom: '15px'
};

const estiloBoton = {
    backgroundColor: '#800020',
    color: '#fff',
    border: 'none',
    padding: '10px 15px',
    borderRadius: '4px',
    cursor: 'pointer'
};

export default Dashboard;