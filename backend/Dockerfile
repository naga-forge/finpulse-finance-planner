# Stage 1: Build with Maven
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal Runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S finpulse && adduser -S finpulse -G finpulse
COPY --from=build /app/target/*.jar app.jar
RUN chown -R finpulse:finpulse /app
USER finpulse
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
