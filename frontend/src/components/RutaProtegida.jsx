import React from 'react';
import { Navigate } from 'react-router-dom';

function RutaProtegida({ children }) {
    const sesionActiva = sessionStorage.getItem('sesionDIF');

    if (!sesionActiva) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default RutaProtegida;