import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1796389716215 implements MigrationInterface {
  name = 'CreateTasks1796389716215';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE \`tasks\` (
                \`id\` varchar(36) NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                \`name\` varchar(60) NOT NULL,
                \`checked\` tinyint NOT NULL DEFAULT 0,
                \`position\` int NOT NULL DEFAULT '0',
                INDEX \`IDX_84fce9d0c511ca63faa1a54217\` (\`position\`),
                PRIMARY KEY (\`id\`)
            ) ENGINE = InnoDB
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX \`IDX_84fce9d0c511ca63faa1a54217\` ON \`tasks\`
        `);
    await queryRunner.query(`
            DROP TABLE \`tasks\`
        `);
  }
}
