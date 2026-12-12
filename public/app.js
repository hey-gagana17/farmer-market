const API_BASE_URL = window.location.origin;
let allCrops = [];
let currentLat = "";
let currentLng = "";

function goHome() {
    document.getElementById("welcome").classList.remove("hidden");
    document.getElementById("farmer").classList.add("hidden");
    document.getElementById("consumer").classList.add("hidden");
}

function showFarmer() {
    document.getElementById("welcome").classList.add("hidden");
    document.getElementById("farmer").classList.remove("hidden");
    document.getElementById("consumer").classList.add("hidden");
}

function showConsumer() {
    document.getElementById("welcome").classList.add("hidden");
    document.getElementById("farmer").classList.add("hidden");
    document.getElementById("consumer").classList.remove("hidden");
    fetchCropsFromServer();
}

function detectGPS() {
    const status = document.getElementById("gpsStatus");
    if (!navigator.geolocation) {
        status.textContent = "GPS not supported.";
        return;
    }
    status.textContent = "Fetching GPS...";
    navigator.geolocation.getCurrentPosition(
        function(pos) {
            currentLat = pos.coords.latitude;
            currentLng = pos.coords.longitude;
            status.textContent = "GPS Locked: " + currentLat.toFixed(4) + ", " + currentLng.toFixed(4);
        },
        function() {
            status.textContent = "Could not access GPS.";
        }
    );
}

document.getElementById("cropForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    const btn = document.getElementById("submitBtn");
    const msg = document.getElementById("uploadMessage");

    const fd = new FormData();
    fd.append("farmer_name", document.getElementById("farmerName").value.trim());
    fd.append("farmer_phone", document.getElementById("farmerPhone").value.trim());
    fd.append("crop_name", document.getElementById("cropName").value.trim());
    fd.append("price", document.getElementById("cropPrice").value);
    fd.append("quantity", document.getElementById("cropQuantity").value);
    fd.append("location_name", document.getElementById("cropLocation").value.trim());
    fd.append("latitude", currentLat);
    fd.append("longitude", currentLng);

    const file = document.getElementById("cropImage").files[0];
    if (file) fd.append("image", file);

    btn.disabled = true;
    btn.textContent = "Uploading...";
    msg.textContent = "";

    try {
        const res = await fetch(API_BASE_URL + "/api/crops", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        msg.textContent = "Harvest uploaded live!";
        alert("Crop uploaded successfully!");
        document.getElementById("cropForm").reset();
        document.getElementById("gpsStatus").textContent = "";
    } catch (err) {
        alert("Error: " + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = "Upload Harvest Live";
    }
});

async function fetchCropsFromServer() {
    const list = document.getElementById("cropList");
    list.innerHTML = "<div class='box'><h3>Loading fresh crops...</h3></div>";
    try {
        const res = await fetch(API_BASE_URL + "/api/crops");
        if (!res.ok) throw new Error("Server error");
        allCrops = await res.json();
        displayCrops();
    } catch (err) {
        list.innerHTML = "<div class='box'><h3>Could not connect to server!</h3></div>";
    }
}

function displayCrops() {
    const list = document.getElementById("cropList");
    const search = document.getElementById("searchInput").value.toLowerCase();
    list.innerHTML = "";

    const filtered = allCrops.filter(function(c) {
        return (c.crop_name && c.crop_name.toLowerCase().includes(search)) ||
               (c.location_name && c.location_name.toLowerCase().includes(search));
    });

    if (filtered.length === 0) {
        list.innerHTML = "<div class='box'><h3>No crops found.</h3></div>";
        return;
    }

    const fallbackImg = "https:" + "https://placehold.co";

    for (let i = 0; i < filtered.length; i++) {
        const c = filtered[i];
        const phone = c.farmer_phone || "9876543210";
        const farmer = c.farmer_name || "Local Farmer";
        const img = c.image_url || fallbackImg;

        const card = document.createElement("div");
        card.className = "crop-card";
        card.innerHTML =
            '<img src="' + img + '" onerror="this.src=\'' + fallbackImg + '\'">' +
            '<h3>' + c.crop_name + '</h3>' +
            '<p>Farmer: <strong>' + farmer + '</strong></p>' +
            '<p>Price: Rs ' + c.price + ' / KG</p>' +
            '<p>Quantity: ' + c.quantity + ' KG</p>' +
            '<p>Location: ' + (c.location_name || "Local Farm") + '</p>' +
            '<div class="action-buttons">' +
            '<button class="call-btn" onclick="callFarmer(\'' + phone + '\')">Call</button>' +
            '<button class="whatsapp-btn" onclick="whatsappFarmer(\'' + phone + '\', \'' + c.crop_name + '\')">WhatsApp</button>' +
            '</div>';
        list.appendChild(card);
    }
}

function callFarmer(num) {
    window.location.href = "tel:+91" + num.replace(/\D/g, "");
}

function whatsappFarmer(num, crop) {
  const msg = encodeURIComponent("Hello! I saw your fresh " + crop + " on Local Farmer Market.");
  const waUrl = ["https:", "", "wa.me", "91" + num.replace(/\D/g, "").slice(-10)].join("/") + "?text=" + msg;
  const a = document.createElement("a");
  a.href = waUrl;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
