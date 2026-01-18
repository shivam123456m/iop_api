// const mongoose = require("mongoose");
// const cors = require("cors");
// const express = require("express");
// const bodyParser = require("body-parser");
// const jwt = require("jsonwebtoken");
// const cookieParser = require("cookie-parser");
// const route = require("./routes/routes");
// const questionRoute = require("./routes/questionRoute");
// const userRoutes = require("./routes/userRoutes");
// const http = require("http");
// const { Server } = require("socket.io");
// const helmet = require("helmet");
// require("dotenv").config();

// const app = express();
// const server = http.createServer(app);

// app.use(express.json()); // built-in, replaces bodyParser.json()
// app.use(express.urlencoded({ extended: true }));

// const io = new Server(server, {
//   cors: {
//     origin: ["http://localhost:3000", "http://localhost:3001"],
//     methods: ["GET", "POST"],
//     credentials: true,
//   },
// });
// io.on("connection", (socket) => {
//   console.log("New client connected:", socket.id);

//   // Relay WebRTC signals between peers
//   socket.on("signal", (payload) => {
//     io.to(payload.target).emit("signal", {
//       source: socket.id,
//       signal: payload.signal,
//     });
//   });

//   // Candidate joins a room
//   socket.on("join-room", (roomId) => {
//     socket.join(roomId);
//     console.log(`Socket ${socket.id} joined room ${roomId}`);
//     socket.to(roomId).emit("user-joined", socket.id);
//   });

//   socket.on("disconnect", () => {
//     console.log("Client disconnected:", socket.id);
//   });
// });

// // Middleware
// app.use(
//   helmet({
//     hidePoweredBy: true,
//     frameguard: { action: "deny" },
//     crossOriginResourcePolicy: { policy: "cross-origin" },
//     hsts: {
//       maxAge: 31536000,
//       includeSubDomains: true,
//       preload: true,
//     },
//   })
// );

// app.use(cookieParser());
// app.use(express.static("public"));
// app.use(express.static("uploads"));

// const corsOptions = {
//   origin: ["http://localhost:3000", "http://localhost:3001"],
//   credentials: true,
//   optionsSuccessStatus: 200,
// };

// app.use(cors(corsOptions));
// app.options("*", cors(corsOptions));

// app.use((req, res, next) => {
//   const origin = req.headers.origin;
//   if (corsOptions.origin.includes(origin)) {
//     res.header("Access-Control-Allow-Origin", origin);
//   }
//   res.header("Access-Control-Allow-Credentials", "true");
//   res.header("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS,POST,PUT");
//   res.header(
//     "Access-Control-Allow-Headers",
//     "Origin, X-Requested-With, Content-Type, Accept, Authorization"
//   );
//   next();
// });

// app.use(
//   "/pdfs",
//   express.static("./uploads/pdfs", {
//     setHeaders: (res, path) => {
//       res.set("Access-Control-Allow-Origin", "https://kssadmin.biharsports.org");
//       res.set("Access-Control-Allow-Credentials", "true");
//       res.set(
//         "Access-Control-Allow-Headers",
//         "Origin, X-Requested-With, Content-Type, Accept, Authorization"
//       );
//       res.set(
//         "Access-Control-Allow-Methods",
//         "GET,HEAD,OPTIONS,POST,PUT"
//       );
//     },
//   })
// );

// // Database
// const connectToDatabase = async (dbURI) => {
//   try {
//     await mongoose.connect(dbURI);
//     console.log(`Connected to the database successfully`);
//   } catch (error) {
//     console.error("Database connection error:", error);
//   }
// };

// const defaultDbURI = process.env.Original_DB;
// connectToDatabase(defaultDbURI);

// app.use("/api", route);
// app.use("/question", questionRoute);
// app.use("/user", userRoutes);

// app.get("/get-ip", (req, res) => {
//   const ipAddress =
//     req.ip || req.headers["x-forwarded-for"] || req.connection.remoteAddress;
//   res.json({ ip: ipAddress });
// });

// app.get("/check/health", (req, res) => {
//   return res.status(200).json({ status: "healthy" });
// });

// // Error middleware
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).send("Internal Server Error");
// });


// // ✅ Start the server with socket.io
// const PORT = process.env.PORT || 5010;
// server.listen(PORT, () => {
//   console.log("Express + Socket.IO server running on port:", PORT);
// });


const mongoose = require("mongoose");
const cors = require("cors");
const express = require("express");
const cookieParser = require("cookie-parser");
const route = require("./routes/routes");
const questionRoute = require("./routes/questionRoute");
const userRoutes = require("./routes/userRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const adminRoutes = require("./routes/adminRoutes");
const examBuilderRoutes = require("./routes/examBuilderRoute");
const bodyParser = require("body-parser")
const filehandleRoutes = require("./routes/filehandleRoutes")
// Import models to register them with Mongoose
require("./model/examBuilder/examBuilderModel");
require("./model/candidate/candidateModel");
require("./model/session/Session");
require("./model/admin/adminModel");
require("./model/questionBank/questionModel");
const http = require("http");
const { Server } = require("socket.io");
const helmet = require("helmet");
require("dotenv").config();
const creditRoutes = require("./routes/creditRoutes")

// Socket handler
const registerExamSocket = require("./socket/examSocket");

const app = express();
const server = http.createServer(app);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const corsOptions = {
  origin: [
    "http://localhost:3000", 
    "http://localhost:3001",
    "http://cbt.excob.com",
    'http://www.cbt.excob.com',
    "https://cbt.excob.com",
    'https://www.cbt.excob.com',
  ],
  
  credentials: true,
};
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(
  helmet({
    hidePoweredBy: true,
    frameguard: { action: "deny" },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(cookieParser());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(express.static("uploads"));

// Routes



// Health check
app.get("/check/health", (req, res) => {
  return res.status(200).json({ status: "healthy" });
});

// DB connection
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (corsOptions.origin.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS,POST,PUT,DELETE,PATCH");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  next();
});

app.use(
  "/pdfs",
  express.static("./uploads/pdfs", {
    setHeaders: (res, path) => {
      res.set("Access-Control-Allow-Origin", "https://kssadmin.biharsports.org");
      res.set("Access-Control-Allow-Credentials", "true");
      res.set(
        "Access-Control-Allow-Headers",
        "Origin, X-Requested-With, Content-Type, Accept, Authorization"
      );
      res.set(
        "Access-Control-Allow-Methods",
        "GET,HEAD,OPTIONS,POST,PUT,DELETE,PATCH"
      );
    },
  })
);

// Database
const connectToDatabase = async (dbURI) => {
  try {
    await mongoose.connect(dbURI);
    console.log(`Connected to the database successfully`);
  } catch (error) {
    console.error("Database connection error:", error);
  }
};
connectToDatabase(process.env.Original_DB);

// Initialize Socket.IO
const io = new Server(server, {
  cors: corsOptions,
  credentials: true,

})

app.use("/api", route);
app.use("/question", questionRoute);
app.use("/user", userRoutes);
app.use("/candidate", candidateRoutes);
app.use("/admin", adminRoutes);
app.use("/upload",filehandleRoutes) 
app.use("/exam", examBuilderRoutes);
app.use("/credit", creditRoutes)

app.get("/check/health",(req,res)=>{
      return res
        .status(200)
        .json({ message: "Server is healthy" });
    })

    


app.get("/get-ip", (req, res) => {
  const ipAddress =
    req.ip || req.headers["x-forwarded-for"] || req.connection.remoteAddress;
  res.json({ ip: ipAddress });
});
registerExamSocket(io);

// Start server
const PORT = process.env.PORT || 5010;
server.listen(PORT, () => {
  console.log("Express + Socket.IO server running on port:", PORT);
});
