const fs = require('fs');
const database = require('./database');

const fileData = fs.readFileSync(`./apartments.txt`, { encoding: 'utf-8' });

const dataLines = fileData.split('\n');

let f_arr = [];

for (const line of dataLines) {
    const splitData = line.split(',');

    if (splitData.length < 6) continue;

    if (!splitData.includes(`“available”`)) continue;

    let arr = [];

    for (let i = 0; i < splitData.length; i++) {
        if (splitData[i].length <= 8) {
            const parsedInt = parseInt(splitData[i]);

            if (!isNaN(parsedInt)) arr.push(parsedInt);
        }
    }

    f_arr.push(arr);
}

async function to_db() {
    let i = 0;
    for (const item of f_arr) {
        i++;

        console.log(item);

        await database.insertRoom(i, item[1], item[0], "https://dq5r178u4t83b.cloudfront.net/wp-content/uploads/sites/125/2020/06/15182916/Sofitel-Dubai-Wafi-Luxury-Room-Bedroom-Skyline-View-Image1_WEB.jpg", item[6], true, item[2]);
    }
}

to_db();

// console.log(f_arr.length);