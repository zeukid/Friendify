#!/bin/bash

set -e

AWS_REGION="us-east-1"
AWS_ACCOUNT_ID="YOUR_AWS_ACCOUNT_ID"
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
BACKEND_IMAGE="${ECR_REGISTRY}/friendify-backend:latest"
FRONTEND_IMAGE="${ECR_REGISTRY}/friendify-frontend:latest"
SERVICE_ROLE_ARN="arn:aws:iam::${AWS_ACCOUNT_ID}:role/AppRunnerServiceRole"

echo "Deploying Friendify to AWS App Runner..."
echo "Backend Image: ${BACKEND_IMAGE}"
echo "Frontend Image: ${FRONTEND_IMAGE}"

echo "Creating/updating backend App Runner service..."
aws apprunner create-service \
  --service-name friendify-backend \
  --source-configuration '{"ImageRepository":{"ImageIdentifier":"'${BACKEND_IMAGE}'","ImageRepositoryType":"ECR","ImageConfiguration":{"Port":"5000","RuntimeEnvironmentVariables":{}}},"AutoDeploymentsEnabled":true}' \
  --instance-configuration '{"Cpu":"0.25 vCPU","Memory":"512 MB","InstanceRoleArn":"'${SERVICE_ROLE_ARN}'"}' \
  --region ${AWS_REGION} 2>/dev/null || \
aws apprunner update-service \
  --service-arn "arn:aws:apprunner:${AWS_REGION}:${AWS_ACCOUNT_ID}:service/friendify-backend" \
  --source-configuration '{"ImageRepository":{"ImageIdentifier":"'${BACKEND_IMAGE}'","ImageRepositoryType":"ECR","ImageConfiguration":{"Port":"5000"}}}' \
  --region ${AWS_REGION}

echo "Creating/updating frontend App Runner service..."
aws apprunner create-service \
  --service-name friendify-frontend \
  --source-configuration '{"ImageRepository":{"ImageIdentifier":"'${FRONTEND_IMAGE}'","ImageRepositoryType":"ECR","ImageConfiguration":{"Port":"5173","RuntimeEnvironmentVariables":{}}},"AutoDeploymentsEnabled":true}' \
  --instance-configuration '{"Cpu":"0.25 vCPU","Memory":"512 MB","InstanceRoleArn":"'${SERVICE_ROLE_ARN}'"}' \
  --region ${AWS_REGION} 2>/dev/null || \
aws apprunner update-service \
  --service-arn "arn:aws:apprunner:${AWS_REGION}:${AWS_ACCOUNT_ID}:service/friendify-frontend" \
  --source-configuration '{"ImageRepository":{"ImageIdentifier":"'${FRONTEND_IMAGE}'","ImageRepositoryType":"ECR","ImageConfiguration":{"Port":"5173"}}}' \
  --region ${AWS_REGION}

echo "Deployment submitted! Check AWS App Runner console for status."
