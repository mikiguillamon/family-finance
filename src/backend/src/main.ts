import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { env } from "./config/env";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      transform: true
    })
  );

  if (process.env.SKIP_LISTEN === "1") {
    await app.init();
    await app.close();
    return;
  }

  await app.listen(env.port, env.host);
}

bootstrap();
