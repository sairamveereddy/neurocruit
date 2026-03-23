require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const { pgPool } = require('./config/database');

const app = express();
const port = process.env.PORT || 3000;

// Initialize AWS clients
const bedrockRuntime = new BedrockRuntimeClient({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  },
  region: process.env.AWS_REGION || 'us-east-1'
});

const s3Client = new S3Client({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  },
  region: process.env.AWS_REGION || 'us-east-1'
});

// Middleware
app.use(cors());
app.use(express.json());

// Auth routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Stream resume from S3
app.get('/resumes/:filename', async (req, res) => {
  const filename = req.params.filename;
  const s3Key = `resume_input_processed/${filename}`; // Processed resumes folder

  try {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME || 'resume-ranking-bucket',
      Key: s3Key
    });

    const response = await s3Client.send(command);
    res.setHeader('Content-Type', 'application/pdf');
    response.Body.pipe(res);
  } catch (error) {
    console.error(`Error streaming file from S3: ${error}`);
    res.status(404).send('File not found');
  }
});

// Download resume route
app.get('/resumes/download/:filename', async (req, res) => {
  const filename = req.params.filename;
  const s3Key = `resume_input_processed/${filename}`; // Processed resumes folder

  try {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME || 'resume-ranking-bucket',
      Key: s3Key
    });

    const response = await s3Client.send(command);
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Type', 'application/pdf');
    response.Body.pipe(res);
  } catch (error) {
    console.error(`Error downloading file from S3: ${error}`);
    res.status(404).send('File not found');
  }
});

// Helper functions moved to routes/resume-matching.js

// Resume matching routes
/*const resumeMatchingRoutes = require('./routes/resume-matching');
app.use('/api', resumeMatchingRoutes);*/

// Resume search routes (new implementation)
const resumeSearchRoutes = require('./routes/resume-search');
app.use('/api/search', resumeSearchRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!', details: err.message });
});

// Start server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
  console.log(`Excel Path: ${process.env.EXCEL_PATH}`);
  console.log(`Output Directory: ${process.env.OUTPUT_DIR}`);
});
