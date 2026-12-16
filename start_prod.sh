#!/bin/bash
NODE_ENV=production docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
