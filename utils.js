function generateRandomCode(length) {
    const arr = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

    let code = "";

    for (let i = 0; i < length; i++) {
        code += arr[Math.floor(Math.random() * arr.length)];
    }

    return code;
}

module.exports = { generateRandomCode };