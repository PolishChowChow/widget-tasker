import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsersAndSessions1796700112095 implements MigrationInterface {
  name = 'CreateUsersAndSessions1796700112095';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`users\` (
                \`id\` varchar(36) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`email\` varchar(254) NOT NULL,
                \`name\` varchar(60) NOT NULL,
                \`passwordHash\` varchar(255) NULL,
                UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            CREATE TABLE \`sessions\` (
                \`id\` varchar(36) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`userId\` varchar(36) NOT NULL,
                \`tokenHash\` varchar(64) NOT NULL,
                \`expiresAt\` datetime(6) NOT NULL,
                \`lastUsedAt\` datetime(6) NOT NULL,
                INDEX \`IDX_57de40bc620f456c7311aa3a1e\` (\`userId\`),
                UNIQUE INDEX \`IDX_bace6c68efc156fddac9b14bda\` (\`tokenHash\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
    await queryRunner.query(`
            ALTER TABLE \`sessions\`
            ADD CONSTRAINT \`FK_57de40bc620f456c7311aa3a1e6\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE \`sessions\` DROP FOREIGN KEY \`FK_57de40bc620f456c7311aa3a1e6\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_bace6c68efc156fddac9b14bda\` ON \`sessions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_57de40bc620f456c7311aa3a1e\` ON \`sessions\`
        `);
    await queryRunner.query(`
            DROP TABLE \`sessions\`
        `);
    await queryRunner.query(`
            DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\`
        `);
    await queryRunner.query(`
            DROP TABLE \`users\`
        `);
  }
}
