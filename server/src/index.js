const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const createApp = require("./app");

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`MovieNest API server running on http://localhost:${PORT}`);
});
