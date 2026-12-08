import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  type ClearTasksQuery,
  type CreateTask,
  type ReorderTasks,
  type UpdateTask,
  clearTasksQuerySchema,
  createTaskSchema,
  reorderTasksSchema,
  taskIdSchema,
  updateTaskSchema,
} from './tasks.schemas.js';
import { Public } from '@nestjs/authentication';
import { API_V1 } from '../api-version.js';
import { TasksService } from './tasks.service.js';

// Still public and shared by everyone: tasks have no owner yet. Next step: a userId column
// (migration), @CurrentUser() in the service, and dropping @Public() here.
@Public()
@Controller({ path: 'tasks', version: API_V1 })
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  findAll() {
    return this.tasks.findAll();
  }

  @Post()
  create(@Body({ schema: createTaskSchema }) body: CreateTask) {
    return this.tasks.create(body);
  }

  // Static routes before ':id'.
  @Put('order')
  reorder(@Body({ schema: reorderTasksSchema }) body: ReorderTasks) {
    return this.tasks.reorder(body);
  }

  /** DELETE /tasks clears the list; ?checked=true clears only the done tasks. */
  @Delete()
  clear(@Query({ schema: clearTasksQuerySchema }) query: ClearTasksQuery) {
    return this.tasks.clear(query);
  }

  @Get(':id')
  findOne(@Param('id', { schema: taskIdSchema }) id: string) {
    return this.tasks.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: taskIdSchema }) id: string,
    @Body({ schema: updateTaskSchema }) body: UpdateTask,
  ) {
    return this.tasks.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', { schema: taskIdSchema }) id: string) {
    return this.tasks.remove(id);
  }
}
