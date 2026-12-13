---
title: 'Infrastructure as Code (IaC) and Terraform Essentials'
date: '2026-12-13'
parent: null
order: 3
author: 'Rafiul Refat'
category: 'devops'
section: 'DevOps & Cloud'
tags: ['devops', 'iac', 'terraform', 'cloud', 'infrastructure']
---

Learn Infrastructure as Code (IaC) fundamentals with Terraform—declarative state management, remote locking, reusable modules, and safe plan-and-apply CI workflows.

## Why Manual Cloud ClickOps Breaks Down

Clicking through a cloud console to create VPCs, databases, S3 buckets, and IAM roles feels fast on day one—until staging drifts from production, a misconfigured firewall rule causes an outage, or you need to spin up a second region for disaster recovery. **Infrastructure as Code (IaC)** stores your cloud architecture in version-controlled files so infrastructure changes go through the exact same code review, diffing, and CI checks as application code.

## Declarative vs. Imperative IaC

| Approach | How You Define Infrastructure | Tools | Key Advantage |
| --- | --- | --- | --- |
| **Declarative** | Describe the *desired end state*; tool computes the diff | Terraform, OpenTofu, CloudFormation, Pulumi | Idempotent—re-running produces zero unintended duplicates |
| **Imperative** | Write step-by-step commands to reach a state | Bash scripts, cloud CLI commands | Quick for one-off tasks, fragile when partially failed |

## Core Terraform Building Blocks

A minimal Terraform configuration defines providers, resources, input variables, and outputs:

```hcl
terraform {
  required_version = ">= 1.8.0"

  backend "s3" {
    bucket         = "myorg-terraform-state"
    key            = "prod/app/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-state-locks"
    encrypt        = true
  }
}

variable "environment" {
  type    = string
  default = "production"
}

resource "aws_s3_bucket" "uploads" {
  bucket = "devscripts-uploads-${var.environment}"
}

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket                  = aws_s3_bucket.uploads.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "uploads_bucket_name" {
  value = aws_s3_bucket.uploads.bucket
}
```

## Understanding Terraform State (and Why Remote Locking Matters)

Terraform tracks the mapping between your `.tf` files and real cloud resources inside a **state file (`terraform.tfstate`)**.

- **Never commit `terraform.tfstate` to Git**: State files frequently contain sensitive attributes (database passwords, connection strings, private keys).
- **Always store state in an encrypted remote backend** (S3 + DynamoDB lock, GCS, or Terraform Cloud) with versioning enabled.
- **Enable state locking** so two engineers or CI pipelines cannot run `terraform apply` at the exact same time and corrupt your infrastructure.

## The Safe Plan-and-Apply Workflow

Treat infrastructure changes with strict pull-request discipline:

1. **`terraform fmt -check` & `terraform validate`**: Verify formatting and syntax automatically in CI.
2. **`terraform plan -out=tfplan`**: Generate an exact preview showing every resource to be **created (`+`)**, **updated (`~`)**, or **destroyed (`-`)**—post this diff directly on the pull request.
3. **Review destructive diffs carefully**: Watch for `# forces replacement` warnings on stateful resources like RDS databases (protect them with `lifecycle { prevent_destroy = true }`).
4. **`terraform apply tfplan`**: Apply the exact reviewed plan after PR approval on the main branch.

## Organizing Environments Cleanly

Isolate `staging` and `production` into **separate state files** (separate folders or backends) sharing versioned reusable **modules** (`modules/postgres`, `modules/redis`, `modules/web-service`). That way, an experimental change in staging can never accidentally destroy a production database.
