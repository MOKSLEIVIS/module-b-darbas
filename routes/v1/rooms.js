const express = require('express');
const router = express.Router();
const { getAvailableRooms, getRoomById, roomExists, createReservation, checkAvailability } = require('../../database');

router.get("/:id", async (req, res) => {
    const roomId = req.params.id;

    if (roomId === null || roomId === undefined || !roomId) return res.status(404).json({ "error": "A room with this ID does not exist" });

    const resp = await getRoomById(roomId);

    if (resp !== null) {
        res.status(200).json({ room: [resp] });
    } else {
        res.status(404).json({ "error": "A room with this ID does not exist" });
    }
});

router.get("/", async (req, res) => {
    const resp = await getAvailableRooms();

    if (resp !== null) {
        const result = Object.groupBy(resp, ({ id }) => id);

        let arr = [];

        for (const key of Object.keys(result)) {
            const obj = {
                id: result[key][0].id,
                number: result[key][0].number,
                capacity: result[key][0].capacity,
                floor: result[key][0].floor,
                room_image: result[key][0].room_image,
                price: result[key][0].price,
                wifi: result[key][0].wifi,
                parking: result[key][0].parking,
                reservations: result[key].map((item) => ({
                    id: item.r_id,
                    checkin: item.checkin,
                    checkout: item.checkout
                }))
            };

            arr.push(obj);
        }

        res.status(200).json({ "rooms": arr });
    } else {
        res.status(404).json({ error: "no data found" });
    }
});

router.get("/availability/checkin/:checkin/checkout/:checkout", async (req, res) => {
    const checkinDate = req.params.checkin;
    const checkoutDate = req.params.checkout;

    if (checkinDate === null || checkinDate === undefined || !checkinDate) return res.status(404).json({ "error": "Bad checkin date format or date not provided" });
    if (checkoutDate === null || checkoutDate === undefined || !checkoutDate) return res.status(404).json({ "error": "Bad checkout date format or date not provided" });

    console.log(new Date(checkinDate).toUTCString());
    console.log(new Date(checkoutDate).toUTCString());

    const resp = await checkAvailability(checkinDate, checkoutDate);

    if (resp !== null) {
        res.status(200).json({ rooms: resp });
    } else {
        res.status(500).json({ error: "Internal server error." });
    }
});

router.post("/:id/reservation", async (req, res) => {
    const roomId = req.params.id;

    if (roomId === null || roomId === undefined || !roomId) return res.status(404).json({ "error": "A room with this ID does not exist" });

    if (req.body === undefined) return res.status(404).json({ "error": "A room with this ID does not exist" });

    const roomRes = await roomExists(roomId);

    if (!roomRes) return res.status(404).json({ "error": "A room with this ID does not exist" });

    const { name, address, city, zip, country, checkin, checkout } = req.body;

    let fields = {};

    if (name === null || name === undefined || !name) fields["name"] = "The name field is required.";
    if (address === null || address === undefined || !address) fields["address"] = "The address field is required.";
    if (city === null || city === undefined || !city) fields["city"] = "The city field is required.";
    if (zip === null || zip === undefined || !zip) fields["zip"] = "The zip field is required.";
    if (country === null || country === undefined || !country) fields["country"] = "The country field is required.";
    if (checkin === null || checkin === undefined || !checkin) fields["checkin"] = "The checkin field is required.";
    if (checkout === null || checkout === undefined || !checkout) fields["checkout"] = "The checkout field is required.";

    if (Object.keys(fields).length > 0) return res.status(422).json({ "error": "Validation failed", "fields": fields });

    const resp = await createReservation(name, address, city, zip, country, checkin, checkout, roomId);
    
    if (resp !== null) {
        res.status(201).json({ reservations: [resp] });
    } else {
        res.status(500).json({ error: "Internal server error." });
    }
});

module.exports = router;