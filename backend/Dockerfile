FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /app
COPY pom.xml ./
RUN mvn dependency:go-offline
COPY src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd --system --create-home AppUser
COPY --from=builder /app/target/*.jar app.jar
RUN chown AppUser:AppUser app.jar
USER AppUser
EXPOSE 8080
ENTRYPOINT [ "java", "-jar", "app.jar"]