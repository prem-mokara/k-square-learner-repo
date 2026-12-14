# Day 1 -- ClaimDesk Docker Work

## Objective

Improve the ClaimDesk Docker image so it is smaller, contains only the
files required to run the application, runs with a non-root user, and
includes a health check.

## Environment

-   Cloud VM: AWS EC2 (Ubuntu)
-   Repository directory: `~/fde`
-   Application directory: `~/fde/claims-app`
-   Docker Engine installed and running on the EC2 instance
-   Docker work was performed on the EC2 instance. Docker Desktop on the
    local computer is optional; Docker Hub is the registry used for
    sharing images.

## 1. Inspected the starter application and Dockerfile

Reviewed the ClaimDesk application files, `requirements.txt`, and the
original Dockerfile.

The original Dockerfile used `python:3.12`, copied the whole project
into the image, installed requirements, and started Uvicorn on port
8000.

### Issues identified

-   The full Python base image was larger than necessary.
-   `COPY . .` included files that were not needed at runtime.
-   Dependencies and runtime files were built in a single stage.
-   The application did not explicitly run as a dedicated non-root user.
-   No Docker health check was configured.
-   A `.dockerignore` file was needed to exclude unnecessary
    build-context files.

## 2. Built and measured the starter image

Built the original image before changing the Dockerfile:

``` bash
docker build -t claimdesk:before .
docker images
```

Recorded starter image details:

  Image                  Content size     Reported disk usage
  -------------------- -------------- -----------------------
  `claimdesk:before`           456 MB   Approximately 1.75 GB

The content size and disk usage are different Docker measurements; the
456 MB value was the reported content size.

## 3. Optimized the Dockerfile

Updated the Dockerfile to use a multi-stage build.

### Build stage

-   Base image: `python:3.12-slim`
-   Copied only `requirements.txt`.
-   Installed Python dependencies into `/install` using
    `pip --no-cache-dir --prefix=/install`.

### Runtime stage

-   Used `python:3.12-slim` as the runtime base image.
-   Copied installed dependencies from the build stage into
    `/usr/local`.
-   Copied only the application code and required scripts:
    -   `app/`
    -   `scripts/`
-   Created a dedicated user named `appuser`.
-   Switched to that user with `USER appuser`.
-   Exposed port `8000`.
-   Added a Docker `HEALTHCHECK` that calls the application's `/health`
    endpoint using Python's `urllib.request`.
-   Kept Uvicorn as the container startup command.

### Why these changes matter

-   Multi-stage builds keep build-only files out of the final runtime
    image.
-   The slim base image reduces unnecessary operating-system packages.
-   Copying only required files keeps the image and build context
    cleaner.
-   Running as `appuser` follows the principle of least privilege.
-   The health check allows Docker to report whether the application
    health endpoint is responding.

## 4. Created `.dockerignore`

Created `claims-app/.dockerignore` with:

``` text
.git
tests/
k8s/
__pycache__/
*.pyc
```

This excludes Git metadata, tests, Kubernetes files, Python cache
directories, and compiled Python files from the Docker build context.

## 5. Built and checked the optimized image

Built the updated image:

``` bash
docker build -t claimdesk:day1 .
```

Listed the images and compared the starter and optimized image sizes:

``` bash
docker images
```

Checked which user the image runs as:

``` bash
docker run --rm claimdesk:day1 whoami
```

Expected and verified user:

``` text
appuser
```

### Image size comparison

  Image                                                         Size
  -------------------- ---------------------------------------------
  `claimdesk:before`                                          456 MB
  `claimdesk:day1`       Record the exact value from `docker images`

Record the optimized image's exact size from the EC2 terminal before
submitting the notes.

## 6. Docker Hub and Docker Desktop -- publishing plan

Clarified the difference between Docker Desktop and Docker Hub:

-   **Docker Desktop** is a local graphical application for viewing and
    managing containers and images.
-   **Docker Hub** is an online container registry where images can be
    stored and shared.

The intended workflow is to build the image on EC2, authenticate to
Docker Hub, tag the image with the Docker Hub namespace, and push it to
the registry.

Commands, to be run after choosing a Docker Hub username and repository:

``` bash
docker login
docker tag claimdesk:day1 <dockerhub-username>/claimdesk:day1
docker push <dockerhub-username>/claimdesk:day1
```

The Docker Hub push is a separate step from building the image. Do not
treat the image as published until the push succeeds and the tag is
visible in the Docker Hub repository.

## 7. Git changes from the EC2 instance

Reviewed how to commit the Docker changes from the cloned repository:

``` bash
cd ~/fde
git status
git remote -v
```

Stage only the intended files:

``` bash
git add claims-app/Dockerfile
git add claims-app/.dockerignore
git add days/day-01/notes.md
```

Commit and push (assuming the current branch is `main` and the remote
permits writes):

``` bash
git commit -m "Complete Day 1 Docker optimization"
git push origin main
```

If the original repository does not grant write access, push the changes
to a fork instead. Never commit passwords, database credentials, API
keys, or other secrets. In particular, do not upload
`claims-app/k8s/config.yaml` if it contains a database password.

## 8. Key learnings

-   A Docker image packages application code and its runtime
    dependencies.
-   Multi-stage builds separate dependency installation from the final
    runtime image.
-   `python:3.12-slim` can reduce unnecessary base-image contents.
-   `.dockerignore` controls which files are sent in the Docker build
    context.
-   `USER appuser` avoids running the application as root.
-   `HEALTHCHECK` lets Docker monitor an application's health endpoint.
-   Docker Hub is the registry; Docker Desktop is a local management
    interface.
-   Git can be used on the EC2 instance to commit and push source
    changes.

## 9. Remaining checks

-   [x] Build the starter image and record its size.
-   [x] Update the Dockerfile to use a multi-stage build.
-   [x] Add `.dockerignore`.
-   [x] Build the optimized image.
-   [x] Verify the image runs as `appuser`.
-   [ ] Add the exact optimized image size to the comparison table.
-   [ ] Run the application with PostgreSQL available and verify the
    `/health` endpoint.
-   [ ] Push the image to Docker Hub and verify the repository tag.
-   [ ] Commit and push the changed files to the user's GitHub
    fork/repository.

**Dependency note:** ClaimDesk initializes its database during
application startup. A standalone run without a reachable PostgreSQL
database may fail even when the Docker image builds successfully. Test
the application health endpoint with PostgreSQL available.
# Day 1 -- ClaimDesk Docker Work

## Objective

Improve the ClaimDesk Docker image so it is smaller, contains only the
files required to run the application, runs with a non-root user, and
includes a health check.

## Environment

-   Cloud VM: AWS EC2 (Ubuntu)
-   Repository directory: `~/fde`
-   Application directory: `~/fde/claims-app`
-   Docker Engine installed and running on the EC2 instance
-   Docker work was performed on the EC2 instance. Docker Desktop on the
    local computer is optional; Docker Hub is the registry used for
    sharing images.

## 1. Inspected the starter application and Dockerfile

Reviewed the ClaimDesk application files, `requirements.txt`, and the
original Dockerfile.

The original Dockerfile used `python:3.12`, copied the whole project
into the image, installed requirements, and started Uvicorn on port
8000.

### Issues identified

-   The full Python base image was larger than necessary.
-   `COPY . .` included files that were not needed at runtime.
-   Dependencies and runtime files were built in a single stage.
-   The application did not explicitly run as a dedicated non-root user.
-   No Docker health check was configured.
-   A `.dockerignore` file was needed to exclude unnecessary
    build-context files.

## 2. Built and measured the starter image

Built the original image before changing the Dockerfile:

``` bash
docker build -t claimdesk:before .
docker images
```

Recorded starter image details:

  Image                  Content size     Reported disk usage
  -------------------- -------------- -----------------------
  `claimdesk:before`           456 MB   Approximately 1.75 GB

The content size and disk usage are different Docker measurements; the
456 MB value was the reported content size.

## 3. Optimized the Dockerfile

Updated the Dockerfile to use a multi-stage build.

### Build stage

-   Base image: `python:3.12-slim`
-   Copied only `requirements.txt`.
-   Installed Python dependencies into `/install` using
    `pip --no-cache-dir --prefix=/install`.

### Runtime stage

-   Used `python:3.12-slim` as the runtime base image.
-   Copied installed dependencies from the build stage into
    `/usr/local`.
-   Copied only the application code and required scripts:
    -   `app/`
    -   `scripts/`
-   Created a dedicated user named `appuser`.
-   Switched to that user with `USER appuser`.
-   Exposed port `8000`.
-   Added a Docker `HEALTHCHECK` that calls the application's `/health`
    endpoint using Python's `urllib.request`.
-   Kept Uvicorn as the container startup command.

### Why these changes matter

-   Multi-stage builds keep build-only files out of the final runtime
    image.
-   The slim base image reduces unnecessary operating-system packages.
-   Copying only required files keeps the image and build context
    cleaner.
-   Running as `appuser` follows the principle of least privilege.
-   The health check allows Docker to report whether the application
    health endpoint is responding.

## 4. Created `.dockerignore`

Created `claims-app/.dockerignore` with:

``` text
.git
tests/
k8s/
__pycache__/
*.pyc
```

This excludes Git metadata, tests, Kubernetes files, Python cache
directories, and compiled Python files from the Docker build context.

## 5. Built and checked the optimized image

Built the updated image:

``` bash
docker build -t claimdesk:day1 .
```

Listed the images and compared the starter and optimized image sizes:

``` bash
docker images
```

Checked which user the image runs as:

``` bash
docker run --rm claimdesk:day1 whoami
```

Expected and verified user:

``` text
appuser
```

### Image size comparison

  Image                                                         Size
  -------------------- ---------------------------------------------
  `claimdesk:before`                                          456 MB
  `claimdesk:day1`       Record the exact value from `docker images`

Record the optimized image's exact size from the EC2 terminal before
submitting the notes.

## 6. Docker Hub and Docker Desktop -- publishing plan

Clarified the difference between Docker Desktop and Docker Hub:

-   **Docker Desktop** is a local graphical application for viewing and
    managing containers and images.
-   **Docker Hub** is an online container registry where images can be
    stored and shared.

The intended workflow is to build the image on EC2, authenticate to
Docker Hub, tag the image with the Docker Hub namespace, and push it to
the registry.

Commands, to be run after choosing a Docker Hub username and repository:

``` bash
docker login
docker tag claimdesk:day1 <dockerhub-username>/claimdesk:day1
docker push <dockerhub-username>/claimdesk:day1
```

The Docker Hub push is a separate step from building the image. Do not
treat the image as published until the push succeeds and the tag is
visible in the Docker Hub repository.

## 7. Git changes from the EC2 instance

Reviewed how to commit the Docker changes from the cloned repository:

``` bash
cd ~/fde
git status
git remote -v
```

Stage only the intended files:

``` bash
git add claims-app/Dockerfile
git add claims-app/.dockerignore
git add days/day-01/notes.md
```

Commit and push (assuming the current branch is `main` and the remote
permits writes):

``` bash
git commit -m "Complete Day 1 Docker optimization"
git push origin main
```

If the original repository does not grant write access, push the changes
to a fork instead. Never commit passwords, database credentials, API
keys, or other secrets. In particular, do not upload
`claims-app/k8s/config.yaml` if it contains a database password.

## 8. Key learnings

-   A Docker image packages application code and its runtime
    dependencies.
-   Multi-stage builds separate dependency installation from the final
    runtime image.
-   `python:3.12-slim` can reduce unnecessary base-image contents.
-   `.dockerignore` controls which files are sent in the Docker build
    context.
-   `USER appuser` avoids running the application as root.
-   `HEALTHCHECK` lets Docker monitor an application's health endpoint.
-   Docker Hub is the registry; Docker Desktop is a local management
    interface.
-   Git can be used on the EC2 instance to commit and push source
    changes.

## 9. Remaining checks

-   [x] Build the starter image and record its size.
-   [x] Update the Dockerfile to use a multi-stage build.
-   [x] Add `.dockerignore`.
-   [x] Build the optimized image.
-   [x] Verify the image runs as `appuser`.
-   [ ] Add the exact optimized image size to the comparison table.
-   [ ] Run the application with PostgreSQL available and verify the
    `/health` endpoint.
-   [ ] Push the image to Docker Hub and verify the repository tag.
-   [ ] Commit and push the changed files to the user's GitHub
    fork/repository.

**Dependency note:** ClaimDesk initializes its database during
application startup. A standalone run without a reachable PostgreSQL
database may fail even when the Docker image builds successfully. Test
the application health endpoint with PostgreSQL available.
