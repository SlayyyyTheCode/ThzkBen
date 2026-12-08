# Real-world dry run: Docker & Terraform, Service Auth & TLS, AI & Architecture

**Date:** 2026-12-07
**Scope:** all 20 Docker & Terraform projects (63 reference solutions), 30 Service Auth & TLS questions and 49 AI & Architecture questions.

**Method:** run every reference solution through the real tools engineers use, and fact-check the quiz content against current specs and docs.

## Summary

| Area | How it was checked | Result |
|---|---|---|
| Dockerfiles (10) | hadolint 2.15, plus **real `docker build` and `docker run`** of 8 images | All build and behave as claimed. 3 lint findings fixed |
| Compose files (14) | `docker compose config` (Compose v5.7), plus **real `docker compose up`** of projects 4 and 10 | All valid. **1 real bug found and fixed** (project 10 never started) |
| nginx (2) | `nginx -t`, plus **live nginx** with backends and curl over HTTP/HTTPS | Routing, 301 redirect, HSTS, TLS 1.1 rejected and TLS 1.3 accepted all verified |
| mosquitto (1) | **Live broker** with real MQTT clients | Anonymous and wrong-password clients refused, valid user accepted, persistence written. 1 real-world gotcha added to the hint |
| Terraform (29 files) | python-hcl2 parse, plus **Checkov 3.4** security scan | All parse. Checkov went from 124 passed / 56 failed to 135 passed / 49 failed (remaining failures explained below) |
| Versions and currency | Checked against vendor docs | 6 outdated facts updated |
| Quizzes (79) | Manual review against RFCs and docs, with web verification of uncertain items | 3 corrections, all content otherwise accurate |

## 1. Docker: real builds

The Go multi-stage image is **8.1 MB** (the build image is 1.2 GB). That confirms project 3's "under 20 MB" goal.

| Project | Verified behaviour |
|---|---|
| 1 Flask | `.dockerignore` keeps `.env`, `.git` and `__pycache__` out of the image. The hardened image reports `healthy` and runs as a non-root user |
| 2 Node | `node --version` reports v24, the container runs as `node`, and `NODE_ENV=production` |
| 3 Go | The version is stamped by `-ldflags` (`api version=2.0.0`) and the OCI labels are present. It runs as UID 65532. The image has no shell (distroless) |
| 5 Hardening | Runs as UID 10001 |
| 8 Targets | `--target prod` and `--target dev` produce different users and CMDs |
| 4 Web + Postgres | Compose waits for `pg_isready` to report healthy (about 6 s) before starting the web app. The app reaches `db:5432` by service name. Port 5432 is not published. Data survives `down` and `up` (named volume) |
| 10 Gateway | Both backends report healthy, then the gateway starts, routes `/api/users/` and `/api/orders/`, and the backends stay unpublished |

### Bugs and gaps fixed

1. **Project 10, real bug:** the healthchecks used `wget`, which doesn't exist in `python:3.12-slim`. In the live run, both backends stayed `unhealthy` forever and the gateway **never started**. The fix uses a Python-based healthcheck. The brief now states the base image, and the hint explains the trap.
2. **Project 7 (mosquitto), live finding:** the broker drops privileges to the `mosquitto` user and refuses to start if it can't read the password file. The hint now explains that the file must be owned by UID 1883 with mode 0700.
3. **hadolint DL3045:** project 6's builder stage copied files without a `WORKDIR`. Fixed.
4. **hadolint DL3025:** projects 1 and 9 used shell-form `HEALTHCHECK` commands. Switched to exec form.
5. **hadolint DL3066:** distroless now uses numeric `USER 65532:65532`, because Kubernetes `runAsNonRoot` can only verify numeric UIDs.
6. **Node 20 reached end of life on 30 April 2026.** Projects 2 and 8 now use `node:24-alpine`, and the criteria accept 22 or 24.
7. **Go 1.22 is out of support.** Project 3 now uses `golang:1.26`.

Remaining hadolint notes are deliberate: DL3008 (pin apt package versions) is widely debated, and four DL3066 infos are for named users like `app` and `node` used in beginner lessons.

## 2. Terraform

All 29 `.tf` and `.tfvars` files parse as valid HCL2. Going further, every configuration was run through **real `terraform validate` against the live AWS provider v6.75.0 schema** and **`terraform fmt -check`** (Terraform 1.10.5). The AWS and `archive` provider plugins were downloaded from `releases.hashicorp.com` into a local filesystem mirror, so `terraform init` ran offline without the provider registry or AWS credentials.

- **`terraform validate`: 10 / 10 configs valid.** This checks every argument name, type and nested block against the real v6 provider schema — the thing HCL parsing and Checkov do not catch. It confirms no v5→v6 arguments were removed or renamed (e.g. `aws_eip.domain`, the split S3 bucket sub-resources, the `aws_s3_bucket_lifecycle_configuration` blocks and the `aws_apigatewayv2_*` resources all validate). Each project was validated as a unit; assumed inputs (e.g. `var.vpc_id`) and resources from other lessons (e.g. `aws_iam_instance_profile.web`) were declared as minimal stubs so validation focused on the learner's code. Project 17's local module interface validated on its own; its root wiring calls a registry module (`terraform-aws-modules/vpc/aws`) that needs the registry and so was not validated offline.
- **`terraform fmt -check`: all 28 HCL files canonically formatted** after one fix — project 16's `backend.tf` `=` alignment drifted when `dynamodb_table` became `use_lockfile`; realigned.
- **Not run:** `terraform plan`. It requires AWS credentials and network access to AWS (for data-source reads such as `data.aws_ami`), neither of which exists here, so it was correctly out of scope.

### Fixed (Checkov finding or currency issue)

| Project | Change |
|---|---|
| 11, 17 | The AWS provider **v6 has been GA since June 2025**. Solutions now pin `~> 6.0`, and the criteria accept 5.x or 6.x |
| 13 | Added `abort_incomplete_multipart_upload`, a common hidden S3 cost (CKV_AWS_300). It is now an acceptance criterion |
| 15 | The AMI filter `al2023-ami-*-x86_64` also matches the stripped-down *minimal* AMI, so it is now `al2023-ami-2023.*-x86_64`. Security group and rule descriptions added (CKV_AWS_23) |
| 16 | The state bucket must be **encrypted and block public access**, because state holds secrets in plain text (CKV2_AWS_6 and CKV_AWS_145). Both are now acceptance criteria. Backend now uses `use_lockfile = true`, since **DynamoDB locking has been deprecated since Terraform 1.11** |
| 19 | The hint notes that the public route is a practice simplification, and that production would add a JWT authorizer and access logs |
| 20 | Guard-rails task: added `storage_encrypted`, `deletion_protection` and IMDSv2 on the launch template (CKV_AWS_16, CKV_AWS_293, CKV_AWS_79) |

### Remaining Checkov failures (intentionally not required)

These are organisation-specific hardening choices, not correctness issues. Examples: cross-region replication and event notifications on every bucket, KMS customer-managed keys everywhere, Lambda inside a VPC with a DLQ and code signing, RDS Performance Insights and enhanced monitoring, and VPC flow logs. Several also fail only because each task is scanned on its own (for example, project 11's beginner bucket has no public-access block, which is the subject of project 13).

`terraform validate` was later run on all 10 configs against the real AWS provider v6.75.0 (see above). `terraform plan` was not run: it needs AWS credentials and network access to AWS for data-source reads, which this environment does not have.

## 3. Service Auth & TLS quiz (30)

All content was reviewed against the relevant RFCs (6125, 8693, 8705, 9449, OAuth 2.0 Security BCP) and the SPIFFE, Istio and Envoy docs.

- **Updated, #26 (OCSP):** the explanation now notes that Let's Encrypt shut down OCSP in August 2025 in favour of CRLs.
- **Corrected, #21 (SPIFFE):** the AWS instance identity document attests the *node*, not the workload.

## 4. AI & Architecture quiz (49)

All content was reviewed (LangChain/LangGraph docs, RAGAS metrics, vLLM, the Microsoft GraphRAG paper, CRAG/Self-RAG/RAPTOR papers, AWS service behaviour).

- **Updated, LangGraph checkpointers:** now names `InMemorySaver` (for tests) and `PostgresSaver` (for production). `MemorySaver` is only an alias now.
- The cloud-architecture scenarios were checked against AWS behaviour: Kinesis per-shard ordering with bisect-on-error and on-failure destinations, DynamoDB per-partition throughput limits, and Aurora Global Database asynchronous replication with Route 53 failover.

## Regression after fixes

- **Validator:** all reference solutions meet their (stricter) criteria and every starter still fails.
- **Browser:** every item on every track was graded through the real UI with 0 failures. The Test Lab works on all tracks, with 0 console errors.
