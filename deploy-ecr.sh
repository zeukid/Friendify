#!/bin/bash

set -e

AWS_REGION="us-east-1"
AWS_ACCOUNT_ID="YOUR_AWS_ACCOUNT_ID"
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
REPOSITORY_NAME="friendify"
BACKEND_IMAGE="${ECR_REGISTRY}/${REPOSITORY_NAME}-backend"
FRONTEND_IMAGE="${ECR_REGISTRY}/${REPOSITORY_NAME}-frontend"
IMAGE_TAG="latest"

echo "=========================================="
echo "Friendify ECR Deployment"
echo "=========================================="
echo "AWS Account: ${AWS_ACCOUNT_ID}"
echo "AWS Region: ${AWS_REGION}"
echo "ECR Registry: ${ECR_REGISTRY}"
echo "=========================================="

echo "[1/5] Authenticating with AWS ECR..."
aws ecr get-login-password --region ${AWS_REGION} | \
  docker login --username AWS --password-stdin ${ECR_REGISTRY}

echo "[2/5] Creating ECR repositories..."
aws ecr create-repository \
  --repository-name ${REPOSITORY_NAME}-backend \
  --region ${AWS_REGION} \
  --encryption-configuration encryptionType=AES \
  2>/dev/null || echo "Backend repository already exists"

aws ecr create-repository \
  --repository-name ${REPOSITORY_NAME}-frontend \
  --region ${AWS_REGION} \
  --encryption-configuration encryptionType=AES \
  2>/dev/null || echo "Frontend repository already exists"

echo "[3/5] Building Docker images..."
docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} ./backend
docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} ./frontend

echo "[4/5] Pushing images to ECR..."
docker push ${BACKEND_IMAGE}:${IMAGE_TAG}
docker push ${FRONTEND_IMAGE}:${IMAGE_TAG}

echo "[5/5] Deployment complete!"
echo "=========================================="
echo "Backend Image URI:"
echo "${BACKEND_IMAGE}:${IMAGE_TAG}"
echo ""
echo "Frontend Image URI:"
echo "${FRONTEND_IMAGE}:${IMAGE_TAG}"
echo "=========================================="
