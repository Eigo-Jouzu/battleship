// Constants
const TIMEOUT = 3000;
// Logs
const logOutput = document.querySelector(".log");
const env = document.querySelector(".env");
// Buttons
const startButton = document.querySelector(".button-start");
const cameraButton = document.querySelector(".button-camera");
const clearButton = document.querySelector(".button-clear");

// Print log on screen
function log(name, text) {
	logOutput.textContent += name + ": " + text + "\n";
	console.log(name + ": " + text + "\n");
}

// Displays log environment information
function logEnvironment() {
	env.textContent = "UserAgent: " + window.navigator.userAgent + "\n" + "isSecureContext: " + window.isSecureContext;
}

// Log errors
window.addEventListener("error", (event) => {
	log("Error", event.message);
});
window.addEventListener("unhandledrejection", (event) => {
	log("Async Error", event.reason);
});

function printTimestamp() {
	const timestamp = "------" + new Date().toLocaleString() + "------\n\n";

	if (logOutput.textContent !== "") {
		logOutput.textContent += "\n";
	}
	logOutput.textContent += timestamp;
	console.log(timestamp);
}

// Test WebRTC functionality
async function testWebRtc() {
	printTimestamp();

	log("RTCPeerConnection", typeof RTCPeerConnection);

	if (typeof RTCPeerConnection === "undefined") {
		endTest();
		return;
	}

	const config = {
		iceServers: [],
	};
	const pc = new RTCPeerConnection(config);
	const dataChannel = pc.createDataChannel("Battleship Channel");
	log("dataChannel", dataChannel.label);
	log(dataChannel.label, "created");

	// Log iceGatheringState
	pc.addEventListener("icegatheringstatechange", () => {
		log("iceGatheringState", pc.iceGatheringState);
	});

	// Log ICE candidates
	// Close the connection when none remain
	pc.addEventListener("icecandidate", (event) => {
		if (event.candidate === null) {
			log("onicecandidate", "done");
			endTest(pc);
		} else {
			const candidate = event.candidate.candidate;
			if (candidate !== "") {
				log("icecandidate", candidate);
				log("icecandidate contains .local", candidate.includes(".local"));
			}
		}
	});

	try {
		// Create offer
		const offer = await pc.createOffer();
		// Set a timer for iceGatheringState timeout
		setTimeout(() => {
			if (pc.iceGatheringState !== "complete") {
				log("iceGatheringState", "timed out");
				endTest(pc);
			}
		}, TIMEOUT);

		// Start Gathering
		await pc.setLocalDescription(offer);
	}
	catch {
		log("Error", error.name);
		log(error.name, error.message);
		endTest(pc);
	}

}

// Test the camera for each video track
async function testCamera() {
	printTimestamp();

	log("mediaDevices type", typeof navigator.mediaDevices);

	try {
		const stream = await navigator.mediaDevices.getUserMedia({ video: true });
		log("getUserMedia", "granted");

		const tracks = stream.getTracks();
		tracks.forEach((track) => {
			log("Track Label", track.label);
			log("Track Kind", track.kind);
			log("Track Enabled", track.enabled);
			log("Track Muted", track.muted);
			log("Track ID", track.id);
			track.stop();
		});
	} catch (error) {
		log("Error", error.name);
		log(error.name, error.message);
	}
}

function clearLog() {
	logOutput.textContent = "";
	console.clear();
}

function setUpButtons() {
	startButton.addEventListener("click", startTest);
	cameraButton.addEventListener("click", testCamera);
	clearButton.addEventListener("click", clearLog);
}

function startTest() {
	startButton.disabled = true;
	logEnvironment();
	testWebRtc();
}

function endTest(pc) {
	if (pc !== undefined) {
		pc.close();
	}
	startButton.disabled = false;
}

setUpButtons();
logEnvironment();