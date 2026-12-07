import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://127.0.0.1:5000/api/beneficiarios';

function Beneficiarios() {
    const navigate = useNavigate();

    const [beneficiarios, setBeneficiarios] = useState([]);
    const [idEditar, setIdEditar] = useState(null);
    const [nombre, setNombre] = useState('');
    const [edad, setEdad] = useState('');
    const [telefono, setTelefono] = useState('');
    const [domicilio, setDomicilio] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);

    // GET: cargar los registros existentes
    const cargarBeneficiarios = async () => {
        try {
            const respuesta = await axios.get(API);
            setBeneficiarios(respuesta.data);
        } catch (error) {
            setMensaje('No se pudieron cargar los beneficiarios.');
        }
    };

    useEffect(() => {
        cargarBeneficiarios();
    }, []);

    const limpiarFormulario = () => {
        setIdEditar(null);
        setNombre('');
        setEdad('');
        setTelefono('');
        setDomicilio('');
    };

    // POST o PUT: guardar o actualizar
    const guardarBeneficiario = async (e) => {
        e.preventDefault();
        setMensaje('');

        // Validar nombre
        const nombreLimpio = nombre.trim();

        const patronNombre =
            /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?:[ '-][A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/;

        if (!patronNombre.test(nombreLimpio)) {
            setMensaje(
                'El nombre solo puede contener letras, espacios y guiones.'
            );
            return;
        }

        if (nombreLimpio.length > 100) {
            setMensaje('El nombre no debe superar los 100 caracteres.');
            return;
        }

        // Validar edad
        if (!/^\d+$/.test(edad)) {
            setMensaje('La edad debe contener únicamente números enteros.');
            return;
        }

        const edadNumero = Number(edad);

        if (!Number.isInteger(edadNumero) || edadNumero < 0 || edadNumero > 120) {
            setMensaje('La edad debe estar entre 0 y 120 años.');
            return;
        }

        // Validar teléfono
        if (!/^\d{10}$/.test(telefono)) {
            setMensaje('El teléfono debe contener exactamente 10 dígitos.');
            return;
        }

        // Validar domicilio
        const domicilioLimpio = domicilio.trim();

        const patronDomicilio =
            /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ #.,/º°()\-]+$/;

        if (!patronDomicilio.test(domicilioLimpio)) {
            setMensaje(
                'El domicilio contiene caracteres no permitidos.'
            );
            return;
        }

        if (domicilioLimpio.length > 200) {
            setMensaje('El domicilio no debe superar los 200 caracteres.');
            return;
        }

        if (!nombreLimpio || !edad || !telefono || !domicilioLimpio) {
            setMensaje('Todos los campos son obligatorios.');
            return;
        }

        setCargando(true);

        const datos = {
            nombre: nombreLimpio,
            edad: edadNumero,
            telefono,
            domicilio: domicilioLimpio
        };

        try {
            if (idEditar === null) {
                await axios.post(API, datos);
                setMensaje('Beneficiario registrado correctamente.');
            } else {
                await axios.put(`${API}/${idEditar}`, datos);
                setMensaje('Beneficiario actualizado correctamente.');
            }

            limpiarFormulario();
            await cargarBeneficiarios();

        } catch (error) {
            setMensaje(
                error.response?.data?.message ||
                'Ocurrió un error al guardar los datos.'
            );
        } finally {
            setCargando(false);
        }
    };

    // Preparar los datos para editar
    const editarBeneficiario = (persona) => {
        setIdEditar(persona.id_beneficiario);
        setNombre(persona.nombre);
        setEdad(String(persona.edad));
        setTelefono(persona.telefono);
        setDomicilio(persona.domicilio);
        setMensaje('');

        window.scrollTo(0, 0);
    };

    // DELETE: eliminar un registro
    const eliminarBeneficiario = async (id) => {
        const confirmar = window.confirm(
            '¿Estás seguro de eliminar este beneficiario?'
        );

        if (!confirmar) return;

        setMensaje('');

        try {
            await axios.delete(`${API}/${id}`);
            setMensaje('Beneficiario eliminado correctamente.');
            await cargarBeneficiarios();

            if (idEditar === id) {
                limpiarFormulario();
            }
        } catch (error) {
            setMensaje(
                error.response?.data?.message ||
                'No se pudo eliminar el beneficiario.'
            );
        }
    };

    const campo = {
        width: '100%',
        padding: '10px',
        marginTop: '6px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        boxSizing: 'border-box'
    };

    const boton = {
        padding: '9px 12px',
        border: 'none',
        borderRadius: '5px',
        cursor: 'pointer',
        fontWeight: 'bold'
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#f4f6f8',
            fontFamily: 'Arial, sans-serif'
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
                <h2>Registro de Beneficiarios</h2>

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

            <main style={{ padding: '30px' }}>
                <section style={{
                    backgroundColor: '#fff',
                    padding: '25px',
                    borderRadius: '10px',
                    maxWidth: '700px',
                    margin: '0 auto 30px'
                }}>
                    <h3 style={{ color: '#800020' }}>
                        {idEditar === null
                            ? 'Registrar beneficiario'
                            : 'Editar beneficiario'}
                    </h3>

                    {mensaje && <p role="status">{mensaje}</p>}

                    <form
                        onSubmit={guardarBeneficiario}
                        style={{ display: 'grid', gap: '15px' }}
                    >
                        <label>
                            Nombre completo:
                            <input
                                style={campo}
                                type="text"
                                value={nombre}
                                maxLength={100}
                                onChange={(e) =>
                                    setNombre(
                                        e.target.value.replace(
                                            /[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'-]/g,
                                            ''
                                        )
                                    )
                                }
                                placeholder="Ej. María José López"
                                required
                            />
                        </label>

                        <label>
                            Edad:
                            <input
                                style={campo}
                                type="text"
                                inputMode="numeric"
                                value={edad}
                                maxLength={3}
                                onChange={(e) =>
                                    setEdad(
                                        e.target.value.replace(/\D/g, '').slice(0, 3)
                                    )
                                }
                                placeholder="Ej. 25"
                                required
                            />
                        </label>

                        <label>
                            Teléfono:
                            <input
                                style={campo}
                                type="tel"
                                inputMode="numeric"
                                value={telefono}
                                maxLength={10}
                                onChange={(e) =>
                                    setTelefono(
                                        e.target.value.replace(/\D/g, '').slice(0, 10)
                                    )
                                }
                                placeholder="10 dígitos"
                                required
                            />
                        </label>

                        <label>
                            Domicilio:
                            <input
                                style={campo}
                                type="text"
                                value={domicilio}
                                maxLength={200}
                                onChange={(e) =>
                                    setDomicilio(
                                        e.target.value.replace(
                                            /[^a-zA-Z0-9áéíóúÁÉÍÓÚüÜñÑ\s#.,/º°()\-]/g,
                                            ''
                                        )
                                    )
                                }
                                placeholder="Ej. Calle Hidalgo #25, Centro"
                                required
                            />
                        </label>

                        <div style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap'
                        }}>
                            <button
                                type="submit"
                                disabled={cargando}
                                style={{
                                    ...boton,
                                    backgroundColor: '#800020',
                                    color: '#fff'
                                }}
                            >
                                {cargando
                                    ? 'Guardando...'
                                    : idEditar === null
                                        ? 'Registrar'
                                        : 'Guardar cambios'}
                            </button>

                            {idEditar !== null && (
                                <button
                                    type="button"
                                    onClick={limpiarFormulario}
                                    style={{
                                        ...boton,
                                        backgroundColor: '#ddd'
                                    }}
                                >
                                    Cancelar edición
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section style={{
                    backgroundColor: '#fff',
                    padding: '25px',
                    borderRadius: '10px',
                    overflowX: 'auto'
                }}>
                    <h3 style={{ color: '#800020' }}>
                        Beneficiarios registrados
                    </h3>

                    <table style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        textAlign: 'left'
                    }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f0e1e5' }}>
                                <th style={{ padding: '10px' }}>Nombre</th>
                                <th style={{ padding: '10px' }}>Edad</th>
                                <th style={{ padding: '10px' }}>Teléfono</th>
                                <th style={{ padding: '10px' }}>Domicilio</th>
                                <th style={{ padding: '10px' }}>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>
                            {beneficiarios.map((persona) => (
                                <tr key={persona.id_beneficiario}>
                                    <td style={{ padding: '10px' }}>
                                        {persona.nombre}
                                    </td>
                                    <td style={{ padding: '10px' }}>
                                        {persona.edad}
                                    </td>
                                    <td style={{ padding: '10px' }}>
                                        {persona.telefono}
                                    </td>
                                    <td style={{ padding: '10px' }}>
                                        {persona.domicilio}
                                    </td>
                                    <td style={{
                                        padding: '10px',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        <button
                                            type="button"
                                            onClick={() => editarBeneficiario(persona)}
                                            style={{
                                                ...boton,
                                                backgroundColor: '#eee',
                                                marginRight: '5px'
                                            }}
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                eliminarBeneficiario(
                                                    persona.id_beneficiario
                                                )
                                            }
                                            style={{
                                                ...boton,
                                                backgroundColor: '#800020',
                                                color: '#fff'
                                            }}
                                        >
                                            Eliminar
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {beneficiarios.length === 0 && (
                                <tr>
                                    <td colSpan="5" style={{ padding: '15px' }}>
                                        No hay beneficiarios registrados.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </section>
            </main>
        </div>
    );
}

export default Beneficiarios;