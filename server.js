const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// Ensure local database file and uploads folder exist
const DB_FILE = path.join(__dirname, 'crops.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname.replace(/\s+/g, '_'))
});
const upload = multer({ storage });

function readCrops() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeCrops(crops) {
  fs.writeFileSync(DB_FILE, JSON.stringify(crops, null, 2));
}

// 1. Health Check Route
app.get('/api/status', (req, res) => {
  res.send('Local Farmer Market Real-Time Backend is LIVE!');
});

// 2. Get Crops
app.get('/api/crops', (req, res) => {
  const { location } = req.query;
  let crops = readCrops();
  if (location) {
    crops = crops.filter(c => (c.location_name || '').toLowerCase().includes(location.toLowerCase()));
  }
  res.json(crops);
});

// 3. Add Crop + Upload Image + Send Real-Time Alert
app.post('/api/crops', upload.single('image'), (req, res) => {
  try {
    const { farmer_name, farmer_phone, crop_name, price, quantity, latitude, longitude, location_name } = req.body;
    const hostUrl = req.protocol + '://' + req.get('host');
    const image_url = req.file ? `${hostUrl}/uploads/${req.file.filename}` : '';

    const newCrop = {
      id: Date.now(),
      farmer_name,
      farmer_phone,
      crop_name,
      price: Number(price),
      quantity: Number(quantity),
      image_url,
      latitude,
      longitude,
      location_name,
      created_at: new Date().toISOString()
    };

    const crops = readCrops();
    crops.unshift(newCrop);
    writeCrops(crops);

    io.emit('new_crop_added', [newCrop]);
    res.status(201).json({ message: 'Crop listed live!', crop: [newCrop] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

io.on('connection', (socket) => {
  console.log('User connected to live market:', socket.id);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));