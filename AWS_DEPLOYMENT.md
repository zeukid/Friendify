# AWS Deployment Guide - Friendify

## Overview
This guide explains how to deploy Friendify to AWS with **minimum costs** using ECR and App Runner.

## Architecture
- **Frontend**: React/Vite app served via App Runner
- **Backend**: FastAPI app served via App Runner  
- **Database**: AWS RDS MySQL (existing setup)
- **Registry**: ECR for container images

## Cost Estimation (Monthly, Minimal)
- **App Runner**: ~$5-10/month (0.25 vCPU, auto-scales to zero)
- **ECR**: ~$0.50/month (image storage)
- **RDS MySQL**: $12-20/month (existing)
- **Data Transfer**: ~$1-5/month
- **TOTAL**: ~$18-35/month

Alternative with ECS Fargate would be $10-15/month but requires more setup.

## Prerequisites
1. AWS Account with CLI configured
2. Docker installed locally
3. `aws-cli` installed: `pip install awscli`
4. RDS MySQL instance already running (you have this)

## Step 1: Setup AWS IAM Role for App Runner

```bash
# Create IAM role for App Runner
aws iam create-role \
  --role-name AppRunnerServiceRole \
  --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Principal": {"Service": "apprunner.amazonaws.com"},
      "Action": "sts:AssumeRole"
    }]
  }'

# Attach policy for ECR access
aws iam attach-role-policy \
  --role-name AppRunnerServiceRole \
  --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly

# Attach policy for RDS access
aws iam put-role-policy \
  --role-name AppRunnerServiceRole \
  --policy-name RDSAccess \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Action": ["rds-db:connect"],
      "Resource": "arn:aws:rds:*:ACCOUNT_ID:db/*"
    }]
  }'
```

## Step 2: Build and Push to ECR

```bash
# Update deploy-ecr.sh with your AWS Account ID
sed -i 's/YOUR_AWS_ACCOUNT_ID/YOUR_ACTUAL_ID/' deploy-ecr.sh

# Run deployment script
bash deploy-ecr.sh
```

This will:
1. Authenticate with ECR
2. Create repositories
3. Build Docker images
4. Push to ECR

## Step 3: Deploy to App Runner

```bash
# Update deploy-apprunner.sh with your AWS Account ID
sed -i 's/YOUR_AWS_ACCOUNT_ID/YOUR_ACTUAL_ID/' deploy-apprunner.sh

# Deploy services
bash deploy-apprunner.sh
```

This will create:
- `friendify-backend` service (auto-scales to 0.25 vCPU)
- `friendify-frontend` service (auto-scales to 0.25 vCPU)

## Step 4: Configure Environment Variables

### For Backend Service:
In AWS Console → App Runner → friendify-backend → Configuration:

```
DB_HOST = your-rds-endpoint.amazonaws.com
DB_USER = admin
DB_PASSWORD = your-password
DB_NAME = friendify
DB_PORT = 3306
CLIENT_ID = your-spotify-client-id
CLIENT_SECRET = your-spotify-client-secret
REDIRECT_URI = https://backend-service-url.awsapprunner.com/auth/callback
FRONTEND_URL = https://frontend-service-url.awsapprunner.com
```

### For Frontend Service:
In AWS Console → App Runner → friendify-frontend → Configuration:

```
VITE_API_URL = https://backend-service-url.awsapprunner.com
```

## Step 5: Update Spotify OAuth Redirect URI

1. Go to Spotify Developer Dashboard
2. Update Redirect URI to App Runner backend URL:
   - `https://friendify-backend-xxxxx.awsapprunner.com/auth/callback`

## Step 6: Test Deployment

1. Open frontend service URL in browser
2. Click "Login with Spotify"
3. Verify OAuth redirects work
4. Test playlist selection and swipe deck

## Scaling & Optimization

### Current Config (Cheapest):
- Max instances: 1
- CPU: 0.25 vCPU
- Memory: 512 MB
- Auto-scales to 0 during inactivity

### For Higher Load:
In App Runner Console, increase to:
- CPU: 0.5 vCPU ($10-15/month per service)
- Memory: 1 GB
- Max instances: 5

## Cost Breakdown

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| App Runner Backend | $5-10 | 0.25 vCPU, auto-scales |
| App Runner Frontend | $5-10 | 0.25 vCPU, auto-scales |
| ECR Storage | $0.50 | Image storage (50 GB free) |
| RDS MySQL | $15-25 | Existing setup |
| Data Transfer | $1-5 | Varies by traffic |
| **TOTAL** | **$26-50** | Minimum viable |

## Troubleshooting

### Services won't start
- Check CloudWatch logs: AWS Console → App Runner → Service → Logs
- Common issues: Missing env vars, RDS unreachable, wrong image URI

### App Runner Health Check Failing
- Ensure health check endpoint exists and is accessible
- Backend: GET / should return `{"status": "ok", "service": "Friendify API"}`
- Frontend: Should serve static files on port 5173

### Images not found in ECR
- Run: `aws ecr describe-repositories --region us-east-1`
- Verify image push completed: `aws ecr describe-images --repository-name friendify-backend`

### RDS Connection Issues
- Ensure RDS security group allows inbound on port 3306 from App Runner security group
- Test connection: `mysql -h endpoint -u user -p`

## Next Steps
1. Set up CloudWatch monitoring
2. Configure auto-scaling policies
3. Set up CI/CD pipeline for automatic deployments
4. Enable HTTPS with AWS Certificate Manager

## Additional Resources
- [AWS App Runner Documentation](https://docs.aws.amazon.com/apprunner/)
- [AWS ECR Documentation](https://docs.aws.amazon.com/ecr/)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
