import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 3000);
  const env = configService.get<string>('environment', 'development');

  // ─── Global Prefix ────────────────────────────────────────────────────────
  app.setGlobalPrefix('api/v1');

  // ─── CORS ─────────────────────────────────────────────────────────────────
  app.enableCors({
    origin: env === 'production' ? process.env.FRONTEND_URL : '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // ─── Global Validation Pipe ───────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // Strip unknown properties
      forbidNonWhitelisted: false, // Don't throw on unknown props
      transform: true,            // Auto-transform types
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── Class Serializer (for @Exclude() in entities) ────────────────────────
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // ─── Swagger Documentation ────────────────────────────────────────────────
  if (env !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Fintech Dashboard API')
      .setDescription(
        `
## Fintech Training Invoice Management System

### Workflow
\`\`\`
TRAINER creates invoice → submits
  ↓
ACCOUNTANT acknowledges (or requests revision/sends missing-details note)
  ↓
MANAGER approves (or rejects)
  ↓
ACCOUNTANT processes payment → PAID
\`\`\`

### Roles
| Role | Access |
|------|--------|
| **TRAINER** | Register, create & submit invoices, view own invoices |
| **ACCOUNTANT** | Acknowledge, request revision, process payment |
| **MANAGER** | Approve / reject invoices |
| **ADMIN** | Manage all users, view everything |

### Predefined Accounts
- **Admin**: admin@fintechdashboard.com / Admin@123456
- **Accountant**: accountant@fintechdashboard.com / Account@123456  
- **Manager**: manager@fintechdashboard.com / Manager@123456

### Indian Tax System (Freelance Training)
- **GST**: 18% on training services (9% CGST + 9% SGST intra-state, or 18% IGST inter-state)
- **TDS**: 10% u/s 194J on professional/technical fees
- **Net Payable** = Invoice Total (Base + GST) - TDS
      `,
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('Authentication', 'Signup, Login, Forgot/Reset Password')
      .addTag('Invoices', 'Full invoice lifecycle management')
      .addTag('Users', 'User profile and admin management')
      .addTag('Notifications', 'In-app notifications')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
    });

    console.log(`\n📚 Swagger Docs: http://localhost:${port}/api/docs\n`);
  }

  await app.listen(port);

  console.log(`\n🚀 Fintech Dashboard running on: http://localhost:${port}/api/v1`);
  console.log(`   Environment: ${env}`);
  console.log(`   Database:    ${configService.get('DB_HOST')}:${configService.get('DB_PORT')}/${configService.get('DB_NAME')}`);
  console.log('\n');
}

bootstrap();
