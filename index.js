const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

const roomsRoute = require('./routes/v1/rooms');
app.use('/module-b/api/v1/rooms/', roomsRoute);

const reservationsRoute = require('./routes/v1/reservations');
app.use('/module-b/api/v1/reservations/', reservationsRoute);

app.listen(port, () => {
    console.log(`Running on http://localhost:${port}`);
});