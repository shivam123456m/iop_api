const mongoose = require("mongoose");
module.exports = (databaseURI) => {
    try {
        mongoose.connect(databaseURI, {
            useUnifiedTopology: true,
        }).then(() => console.log("Connected to database successfully"))
            .catch((error) => console.error("Database connection error:", error));
    }
    catch (e) {
        console.log(e)
    }
}




