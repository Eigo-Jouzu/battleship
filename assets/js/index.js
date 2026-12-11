function buildShareUrl() {
    const base = new URL("game.html", window.location.href);
    return base;
}

let qrCode = null;

function drawQrCode() {
    if (typeof QRCode === "undefined") return;
    const url = buildShareUrl();
    if (qrCode === null) {
        qrCode = new QRCode(document.querySelector(".qr-code"), { text: url.toString(), width: 320, height: 320 });
    } else {
        qrCode.makeCode(url);
    }
}

function init() {
    const qrCaption = document.querySelector(".qr-caption");
    try {
        drawQrCode();
    } catch (error) {
        console.error(error);
        qrCaption.textContent = "Couldn't create QR code: " + error.message;
    }
}

init();