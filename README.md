Aplicación fullstack para gestión de facturas, desarrollada con:

- Backend: ASP.NET Core Web API + EF Core + SQLite

- Frontend: React + TypeScript + Vite

- Autenticación: JWT Bearer

- Base de datos: SQLite con seed automático

La aplicación sigue principalmente una arquitectura en capas (Controller → Lógica → Datos).

EF Core implementa implícitamente Repository y Unit of Work.

Uso DTOs para desacoplar entidades de dominio del contrato API.

La autenticación se integra usando el middleware pipeline de ASP.NET Core.

En frontend utilizo un patrón de protección de rutas tipo Proxy.

- Funcionalidades

    ✔ Búsqueda de facturas con filtros
    
    ✔ Detalle completo de factura
    
    ✔ Registro de pagos
    
    ✔ Emisión de notas de crédito
    
    ✔ Cálculo automático de estados (factura y pago)
    
    ✔ Reportes:
    
    - Resumen general
    - Facturas vencidas +30 días
    
    ✔ Autenticación JWT (login / logout)
    
    ✔ Protección de rutas
    
    ✔ Redirección automática si el token expira
    
    ✔ Tema claro / oscuro / sistema


- Estructura del proyecto

    /backend

      /Invoices.Api
  
        Controllers/
    
        Models/
    
        Data/
    
        Seed/
    
        ...
    
    /frontend

      src/
  
        pages/
    
        components/
    
        api/
    
        ...
    

- Requisitos

    - .NET SDK 8.x
    
    - Node.js 18+ (recomendado 20+)
    
    - npm

- Instalación y ejecución

    - Backend

    Ir a la carpeta del backend:
    
        cd backend/Invoices.Api
    
    
    Restaurar dependencias:
    
        dotnet restore
    
    
    Aplicar migraciones y crear base de datos:
    
        dotnet ef database update
    
    
    Ejecutar:
    
        dotnet run
    
    
    Backend disponible en:
    
        http://localhost:5149
    
    
    Swagger:
    
        http://localhost:5149/swagger

    - Base de datos

    SQLite
    
    Archivo generado automáticamente:
    
        invoices.db
    
    
    Seed automático desde:
    
        Seed/bd_exam_invoices.json
    
    
    El seed solo se ejecuta si la base está vacía.

    - Frontend
    
    Ir a la carpeta del frontend:
    
        cd frontend
    
    
    Instalar dependencias:
    
        npm install
    
    Ejecutar:
    
        npm run dev
    
    Frontend disponible en:
    
        http://localhost:5173

    . Autenticación JWT
    
    La aplicación utiliza JWT para proteger los endpoints.
    
    . Login
    
    POST /auth/login
    
        {
          "email": "admin",
          "password": "123456"
        }
    
    
    Respuesta:
    
        {
          "token": "..."
        }

    El frontend:
    
    Guarda el token en localStorage
    
    Lo envía en cada request como:
    
    Authorization: Bearer <token>
    
    
    Si el backend responde 401:
    
    Se elimina el token
    
    Se redirige automáticamente a /login

- Reglas de negocio

    -Factura inconsistente
    
    - Una factura es inconsistente si:
    
      - Suma de subtotales != totalAmount
    
      - No se permite:
    
        - Registrar pagos
    
        - Emitir notas de crédito
    
    - Estado de factura
    
      - Issued → sin notas de crédito
    
      - Partial → notas de crédito < total
    
      - Cancelled → notas de crédito ≥ total
    
    - Estado de pago
    
      - Paid → pagos cubren total efectivo
    
      - Pending → no pagada y no vencida
    
      - Overdue → no pagada y vencida
    
    - Validaciones
    
      - No se permite pago > saldo
    
      - No se permite NC > saldo
    
      - No se permite operar sobre factura inconsistente
    
    UI / UX
    
    - Tema:
    
      - Sistema
    
      - Claro
    
      - Oscuro
    
    - Toggle persistido en localStorage
    
    - Manejo de errores:
    
      - Se muestran mensajes reales del backend (400 / 409 / etc.)
    
    - Pagos y notas:
    
      - Se actualiza solo el detalle
    
      - No se pierde la selección
    
      - Se muestra confirmación dentro del modal

- Cómo resetear la base

    Eliminar archivo:
    
        backend/Invoices.Api/invoices.db
        
    Luego:
    
        dotnet ef database update
        dotnet run
