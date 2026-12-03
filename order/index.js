import "dotenv/config";
import express from "express";

const app = express();
const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`Order Service is running on port ${PORT}`);
});

app.get('/', (req, res) => {
  res.json([
    { orderId: 101, item: 'Book' },
    { orderId: 102, item: 'Pen' },
  ]);
});
