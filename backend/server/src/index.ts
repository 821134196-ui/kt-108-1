import express from 'express';
import cors from 'cors';
import { errorHandler } from '@gym/common';
import { memberRouter } from '@gym/member';
import { courseRouter } from '@gym/course';
import { ptRouter } from '@gym/pt';
import { storeRouter } from '@gym/store';
import { marketingRouter } from '@gym/marketing';
import { reportRouter } from '@gym/report';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '健身房管理系统 API 运行中' });
});

app.use('/api/members', memberRouter);
app.use('/api/courses', courseRouter);
app.use('/api/pt', ptRouter);
app.use('/api/stores', storeRouter);
app.use('/api/marketing', marketingRouter);
app.use('/api/reports', reportRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
});

export default app;
