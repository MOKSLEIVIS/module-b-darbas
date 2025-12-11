const { Pool } = require('pg');
const { generateRandomCode } = require('./utils');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'hotel',
    password: 'password123',
    port: 5432,
    max: 30,
    connectionTimeoutMillis: 20000,
    idleTimeoutMillis: 45000,
    allowExitOnIdle: false
});

process.on('exit', () => {
    pool.end();
});

process.on('uncaughtException', (error) => {
    console.log(error);
});

async function insertRoom(number, capacity, floor, roomImage, price, wifi, parking) {
    const client = await pool.connect();

    try {
        await client.query(`INSERT INTO rooms (number, capacity, floor, room_image, price, wifi, parking, breakfast) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [number, capacity, floor, roomImage, price, wifi, parking > 0 ? true : false, true]);
    } catch (err) {
        console.log(err);
    } finally {
        client.release();
    }
}

async function getAvailableRooms() {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT rooms.id, rooms.number, rooms.capacity, rooms.floor, rooms.room_image, rooms.price, rooms.wifi, rooms.parking, reservations.id AS r_id, reservations.checkin, reservations.checkout FROM rooms INNER JOIN reservations ON rooms.id = reservations.room_id`, []);

        return res.rows.length > 0 ? res.rows : null;
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function getRoomById(id) {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT rooms.id, rooms.number, rooms.capacity, rooms.floor, rooms.room_image, rooms.price, rooms.wifi, rooms.parking, reservations.id AS r_id, reservations.checkin, reservations.checkout FROM rooms INNER JOIN reservations ON rooms.id = reservations.room_id WHERE rooms.id = $1`, [id]);

        if (res.rows.length === 0) return null;

        return {
            id: res.rows[0].id,
            number: res.rows[0].number,
            capacity: res.rows[0].capacity,
            floor: res.rows[0].floor,
            room_image: res.rows[0].room_image,
            price: res.rows[0].price,
            wifi: res.rows[0].wifi,
            parking: res.rows[0].parking,
            reservations: res.rows.map((item) => ({
                id: item.r_id,
                checkin: item.checkin,
                checkout: item.checkout
            }))
        }
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function roomExists(id) {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT id FROM rooms WHERE id = $1`, [id]);

        return res.rows.length > 0 ? true : false;
    } catch (err) {
        console.log(err);

        return false;
    } finally {
        client.release();
    }
}

async function createReservation(name, address, city, zip, country, checkin, checkout, roomId) {
    const client = await pool.connect();

    try {
        const code = generateRandomCode(10);
        const createdAt = new Date().toUTCString();

        const res = await client.query(`INSERT INTO reservations (code, name, created_at, checkin, checkout, address, city, zip, country, room_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`, [code, name, createdAt, new Date(checkin).toUTCString(), new Date(checkout).toUTCString(), address, city, zip, country, roomId]);
    
        if (res.rows.length === 0) return null;

        const res2 = await getRoomById(roomId);

        if (res2 === null) return null;

        return {
            id: res.rows[0].id,
            code: code,
            name: name,
            created_at: new Date(createdAt).toISOString(),
            reservation_information: {
                checkin: new Date(checkin).toISOString(),
                checkout: new Date(checkout).toISOString(),
                room: {
                    id: roomId,
                    number: res2.number
                }
            }
        };
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function checkAvailability(checkin, checkout) {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT rooms.id FROM rooms INNER JOIN reservations ON rooms.id = reservations.room_id WHERE reservations.checkout >= $1 AND reservations.checkin <= $2 GROUP BY rooms.id`, [new Date(checkout).toUTCString(), new Date(checkin).toUTCString()]);

        const notAvailableMap = res.rows.map((item) => item.id);

        const res2 = await client.query(`SELECT id, number FROM rooms`, []);

        if (res2.rows.length === 0) return null;

        let arr = [];

        for (const row of res2.rows) {
            const obj = {
                id: row.id,
                number: row.number,
                availability: notAvailableMap.includes(row.id) ? false : true
            };

            arr.push(obj);
        }

        return arr;
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function getReservation(name, code) {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT id, code, name, created_at, checkin, checkout, room_id FROM reservations WHERE name = $1 AND code = $2`, [name, code]);

        if (res.rows.length === 0) return null;

        const res2 = await getRoomById(res.rows[0].room_id);

        if (res2 === null) return null;

        return {
            id: res.rows[0].id,
            code: res.rows[0].code,
            name: res.rows[0].name,
            created_at: new Date(res.rows[0].created_at).toISOString(),
            reservation_information: {
                checkin: new Date(res.rows[0].checkin).toISOString(),
                checkout: new Date(res.rows[0].checkout).toISOString(),
                room: {
                    id: res.rows[0].id,
                    number: res2.number
                }
            }
        };
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function checkReservation(id, code, name) {
    const client = await pool.connect();

    try {
        const res = await client.query(`SELECT id FROM reservations WHERE id = $1 AND code = $2 AND name = $3`, [id, code, name]);

        return res.rows.length > 0 ? true : null;
    } catch (err) {
        console.log(err);

        return null;
    } finally {
        client.release();
    }
}

async function deleteReservation(id, code, name) {
    const client = await pool.connect();

    try {
        await client.query(`DELETE FROM reservations WHERE id = $1 AND code = $2 AND name = $3`, [id, code, name]);

        return true;
    } catch (err) {
        console.log(err);

        return false;
    } finally {
        client.release();
    }
}

module.exports = { insertRoom, getAvailableRooms, getRoomById, roomExists, createReservation, checkAvailability, getReservation, checkReservation, deleteReservation };