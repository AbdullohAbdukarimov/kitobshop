import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from '../src/app.setup.js';
import { Role } from '../src/common/enums/role.enum.js';

describe('KitobShop API (e2e)', () => {
  let app: INestApplication<App>;
  let tempDir: string;
  let userToken: string;
  let adminToken: string;
  let bookId: number;
  let reviewId: number;

  beforeAll(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'kitobshop-e2e-'));
    process.env.DB_TYPE = 'sqlite';
    process.env.DATABASE_FILE = join(tempDir, 'test.db');
    process.env.JWT_SECRET = 'test-secret-at-least-32-bytes-long-key';
    process.env.ADMIN_EMAIL = 'seeded-admin@kitobshop.uz';
    process.env.ADMIN_PASSWORD = 'adminpassword';

    const { AppModule } = await import('../src/app.module.js');
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('serves Swagger UI and OpenAPI JSON with Bearer Auth at /api', async () => {
    const uiRes = await request(app.getHttpServer()).get('/api').expect(200);
    expect(uiRes.text).toContain('Swagger UI');

    const jsonRes = await request(app.getHttpServer()).get('/api-json').expect(200);
    expect(jsonRes.body.components?.securitySchemes?.bearer).toBeDefined();
    expect(jsonRes.body.paths?.['/review']?.post?.security).toBeDefined();
    expect(jsonRes.body.paths?.['/review/{id}']?.delete?.security).toBeDefined();
  });

  it('registers USER and logs in seeded ADMIN returning JWT with role', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Test Reader',
        email: 'reader@kitobshop.uz',
        password: 'password123',
        role: Role.USER,
      })
      .expect(201);

    expect(regRes.body.accessToken).toBeTypeOf('string');
    expect(regRes.body.user.role).toBe(Role.USER);
    expect(regRes.body.user.passwordHash).toBeUndefined();
    userToken = regRes.body.accessToken;

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'seeded-admin@kitobshop.uz',
        password: 'adminpassword',
      })
      .expect(200);

    expect(loginRes.body.accessToken).toBeTypeOf('string');
    expect(loginRes.body.user.role).toBe(Role.ADMIN);
    adminToken = loginRes.body.accessToken;
  });

  it('creates and lists books', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/book')
      .send({ title: 'O‘tkan kunlar', author: 'Abdulla Qodiriy' })
      .expect(201);

    expect(createRes.body.id).toBeTypeOf('number');
    bookId = createRes.body.id;

    const listRes = await request(app.getHttpServer()).get('/book').expect(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].title).toBe('O‘tkan kunlar');
  });

  it('enforces auth, validation, and RBAC on /review endpoints', async () => {
    // GET /review is public
    const initialList = await request(app.getHttpServer()).get('/review').expect(200);
    expect(initialList.body).toEqual([]);

    // POST /review without token -> 401
    await request(app.getHttpServer())
      .post('/review')
      .send({ text: 'Great book', rating: 5, bookId })
      .expect(401);

    // POST /review with invalid rating -> 400 (ValidationPipe)
    await request(app.getHttpServer())
      .post('/review')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ text: 'Bad rating', rating: 6, bookId })
      .expect(400);

    // POST /review with non-existent bookId -> 404
    await request(app.getHttpServer())
      .post('/review')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ text: 'Missing book', rating: 5, bookId: 9999 })
      .expect(404);

    // POST /review with valid JWT -> 201
    const createReviewRes = await request(app.getHttpServer())
      .post('/review')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ text: 'Must read!', rating: 5, bookId })
      .expect(201);

    reviewId = createReviewRes.body.id;
    expect(createReviewRes.body.text).toBe('Must read!');
    expect(createReviewRes.body.rating).toBe(5);
    expect(createReviewRes.body.createdAt).toBeDefined();

    // GET /review includes related book
    const listRes = await request(app.getHttpServer()).get('/review').expect(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].book.id).toBe(bookId);

    // DELETE /review/:id without token -> 401
    await request(app.getHttpServer()).delete(`/review/${reviewId}`).expect(401);

    // DELETE /review/:id with USER role -> 403
    await request(app.getHttpServer())
      .delete(`/review/${reviewId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    // DELETE /review/:id with ADMIN role -> 200
    await request(app.getHttpServer())
      .delete(`/review/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // DELETE /review/:id again -> 404
    await request(app.getHttpServer())
      .delete(`/review/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });
});
