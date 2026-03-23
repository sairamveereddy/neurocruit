// aws-credential-check.js
const dotenv = require('dotenv');
const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');

// Load environment variables
dotenv.config();

// AWS Credentials from .env
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'resume-ranking-bucket';

// Initialize S3 client
const s3Client = new S3Client({
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY
  },
  region: AWS_REGION
});

async function checkAwsCredentials() {
  console.log('Checking AWS credentials...');
  
  // Check if credentials are set
  if (!AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) {
    console.error('ERROR: AWS credentials not found in .env file');
    console.log('Please make sure your .env file contains:');
    console.log('AWS_ACCESS_KEY_ID=your_access_key_here');
    console.log('AWS_SECRET_ACCESS_KEY=your_secret_key_here');
    console.log('AWS_REGION=your_region (optional, defaults to us-east-1)');
    return;
  }
  
  // Log credential info (masked for security)
  console.log(`AWS Access Key ID: ${AWS_ACCESS_KEY_ID.substring(0, 4)}...${AWS_ACCESS_KEY_ID.slice(-4)}`);
  console.log(`AWS Secret Access Key: ${AWS_SECRET_ACCESS_KEY.substring(0, 1)}...${AWS_SECRET_ACCESS_KEY.slice(-4)}`);
  console.log(`AWS Region: ${AWS_REGION}`);
  console.log(`Target Bucket: ${BUCKET_NAME}`);
  
  try {
    // Try to list buckets as a simple test
    const command = new ListBucketsCommand({});
    const response = await s3Client.send(command);
    
    console.log('\nAWS Credentials are valid!');
    console.log(`Found ${response.Buckets.length} buckets:`);
    
    // List all buckets
    response.Buckets.forEach(bucket => {
      const isBucketMatch = bucket.Name === BUCKET_NAME;
      console.log(`- ${bucket.Name}${isBucketMatch ? ' (Target bucket!)' : ''}`);
    });
    
    // Check if our target bucket exists in the list
    const bucketExists = response.Buckets.some(bucket => bucket.Name === BUCKET_NAME);
    if (!bucketExists) {
      console.warn(`\nWARNING: Target bucket '${BUCKET_NAME}' not found in your account.`);
      console.log('Please check the S3_BUCKET_NAME in your .env file.');
    }
  } catch (error) {
    console.error('\nERROR: Failed to validate AWS credentials:');
    console.error(error.message);
    
    if (error.name === 'InvalidAccessKeyId') {
      console.log('\nYour AWS Access Key ID appears to be invalid.');
    }
    else if (error.name === 'SignatureDoesNotMatch') {
      console.log('\nYour AWS Secret Access Key appears to be incorrect.');
    }
    
    console.log('\nPlease update your .env file with valid AWS credentials.');
  }
}

// Run the credential check
checkAwsCredentials().catch(console.error);
