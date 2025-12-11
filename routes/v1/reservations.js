const express = require('express');
const { getReservation, deleteReservation, checkReservation } = require('../../database');
const router = express.Router();

router.post('/:id/cancel', async (req, res) => {
    const id = req.params.id;

    if (id === null || id === undefined || !id) return res.status(404).json({ error: "A reservation with this ID does not exist" });

    const { code, name } = req.body;

    if (code === null || code === undefined || !code) return res.status(401).json({ error: "Unauthorized" });
    if (name === null || name === undefined || !name) return res.status(401).json({ error: "Unauthorized" });

    const res_check = await checkReservation(id, code, name);

    if (res_check === null) return res.status(401).json({ error: "Unauthorized" });

    const resp = await deleteReservation(id, code, name);

    if (resp) {
        res.status(201).json({ message: "success" });
    } else {
        res.status(404).json({ error: "A reservation with this ID does not exist" });
    }
});

router.post('/', async (req, res) => {
    const { code, name } = req.body;

    if (code === null || code === undefined || !code) return res.status(401).json({ error: "Unauthorized" });
    if (name === null || name === undefined || !name) return res.status(401).json({ error: "Unauthorized" });

    const resp = await getReservation(name, code);

    if (resp !== null) {
        res.status(200).json({ reservations: [resp] });
    } else {
        res.status(401).json({ error: "Unauthorized" });
    }
});

module.exports = router;