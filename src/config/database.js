const sql = require('mssql');

const dbConfig = {
    user: 'sa',
    password: '123456789',
    server: 'DESKTOP-LTF3GMK',  
    database: 'Kitchenary',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        instanceName: 'PCEDU'  
    }
};

const connectDB = async () => {
    try {
        await sql.connect(dbConfig);
        console.log('Conexión a SQL Server exitosa');
    } catch (error) {
        console.error('Error al conectar a SQL Server:', error.message);
        process.exit(1);
    }
};

module.exports = {
    connectDB,
    sql
};