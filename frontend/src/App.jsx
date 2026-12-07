
import React from 'react';
import {
    BrowserRouter as Router,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Beneficiarios from './pages/Beneficiarios';
import Solicitudes from './pages/Solicitudes';
import Seguimientos from './pages/Seguimientos';
import Reportes from './pages/Reportes';
import Usuarios from './pages/Usuarios';
import RutaProtegida from './components/RutaProtegida';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Login />} />

                <Route
                    path="/dashboard"
                    element={
                        <RutaProtegida>
                            <Dashboard />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/beneficiarios"
                    element={
                        <RutaProtegida>
                            <Beneficiarios />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/solicitudes"
                    element={
                        <RutaProtegida>
                            <Solicitudes />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/seguimientos"
                    element={
                        <RutaProtegida>
                            <Seguimientos />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/reportes"
                    element={
                        <RutaProtegida>
                            <Reportes />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/usuarios"
                    element={
                        <RutaProtegida>
                            <Usuarios />
                        </RutaProtegida>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}

export default App;