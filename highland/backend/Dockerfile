FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml ./
RUN mvn -B -ntp dependency:go-offline

COPY src ./src
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app

# curl cho healthcheck của docker-compose; /app/uploads là volume ảnh upload.
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl \
 && apt-get clean \
 && useradd --system --create-home --home-dir /app sandbox \
 && mkdir -p /app/uploads \
 && chown sandbox:sandbox /app/uploads
COPY --from=build /workspace/target/*.jar /app/app.jar
RUN chown sandbox:sandbox /app/app.jar

USER sandbox
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
