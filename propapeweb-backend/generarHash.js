const bcrypt = require("bcrypt");
// Admin2026$
bcrypt.hash("Admin2026$", 10).then((hash) => {
  console.log("Hash generado:");
  console.log(hash);
});
