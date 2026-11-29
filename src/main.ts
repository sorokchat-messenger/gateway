import { NestFactory } from "@nestjs/core";
import { AppModule } from "./modules/index.js";
import { ConsoleLogger, Logger, StandardSchemaValidationPipe } from "@nestjs/common";
import {
  DocumentBuilder,
  SwaggerModule,
} from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { type AllConfigs } from "./infrastructure/index.js";
import cookieParser from 'cookie-parser';
import {
  AuthorizedOpenapiSchema,
  ChatOpenapiSchema,
  ChatsOpenapiSchema,
  ErrorOpenapiSchema,
  LimitOpenapiSchema,
  LoginOpenapiSchema,
  NewChatOpenapiSchema,
  OffsetOpenapiSchema,
  RegisterOpenapiSchema,
  UpdateChatOpenapiSchema,
  UserOpenapiSchema,
} from "./libs/index.js";
import { GlobalExceptionFilter } from "./global-exception.filter.js";
import { AuditMiddleware, AuditService, HttpReq, HttpRes } from "./modules/audit/index.js";
import { NextFunction } from "express";

const logger = new ConsoleLogger("HTTP(S) Gateway", { colors: true });

async function bootstrap() {
  const application = await NestFactory.create(AppModule, { logger });
  const auditService = application.get<AuditService>(AuditService);
  application.use(cookieParser());
  const middleware = new AuditMiddleware(auditService);
  application.use((request: HttpReq, response: HttpRes, next: NextFunction) => middleware.use(request, response, next));
  application.useGlobalPipes(new StandardSchemaValidationPipe());
  application.useGlobalFilters(new GlobalExceptionFilter());
  const configService =
    application.get<ConfigService<AllConfigs>>(ConfigService);
  const protocol: string = configService.getOrThrow("http.protocol", {
    infer: true,
  });
  const host: string = configService.getOrThrow("http.host", {
    infer: true,
  });
  const port: number = configService.getOrThrow("http.port", {
    infer: true,
  });
  const url: string = `${protocol}://${host}:${port}`;
  const swaggerPath: string = "swagger";
  const swaggerUrl: string = `${url}/${swaggerPath}`;
  const config = new DocumentBuilder()
    .setTitle("Sorokchat messenger API")
    .setDescription("Gateway service for sorokchat microservices")
    .setVersion("1.0")
    .addBearerAuth()
    .build();

  const documentFactory = () => {
    const document = SwaggerModule.createDocument(application, config);

    document.components = {
      ...document.components,
      schemas: {
        ...document.components?.schemas,
        ...RegisterOpenapiSchema.components,
        ...LoginOpenapiSchema.components,
        ...AuthorizedOpenapiSchema.components,
        ...ErrorOpenapiSchema.components,
        ...UserOpenapiSchema.components,
        ...NewChatOpenapiSchema.components,
        ...ChatOpenapiSchema.components,
        ...ChatsOpenapiSchema.components,
        ...UpdateChatOpenapiSchema.components,
        ...OffsetOpenapiSchema.components,
        ...LimitOpenapiSchema.components
      },
    };

    return document;
  };
  SwaggerModule.setup(swaggerPath, application, documentFactory);
  await application.listen(port, () => {
    logger.log(`Service run on ${url}`);
    logger.log(`Swagger run on ${swaggerUrl}`);
  });
}
bootstrap().catch(error => {
  logger.error("Failed to start: ", error instanceof Error ? error.stack : error);
});
