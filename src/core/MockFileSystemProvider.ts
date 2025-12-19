import type { FileData, FileSystemProvider } from '../types';
import { detectFileType, getDefaultColor, getDefaultScale, getFileExtension } from '../utils/fileTypeDetector';

export class MockFileSystemProvider implements FileSystemProvider {
  public readonly name = 'Mock File System';
  public readonly type = 'mock' as const;

  private files: Map<string, FileData> = new Map();
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // TESTING: Swapped file order - moved song_idea.mp3 and sculpture_v2.glb to front
    const mockFiles: FileData[] = [
      this.createMockFile('6', 'song_idea.mp3', '/music/song_idea.mp3', 3145728),
      this.createMockFile('7', 'sculpture_v2.glb', '/models/sculpture_v2.glb', 892000, '#00FF00'),  // Bright green
      this.createMockFile('1', 'vacation.jpg', '/documents/vacation.jpg', 2048000),
      this.createMockFile('2', 'report.docx', '/documents/report.docx', 156000),
      this.createMockFile('3', 'project_alpha.obj', '/models/project_alpha.obj', 524000),
      this.createMockFile('4', 'meeting_notes.txt', '/notes/meeting_notes.txt', 8192),
      this.createMockFile('5', 'demo_reel.mp4', '/videos/demo_reel.mp4', 15728640),
    ];

    mockFiles.forEach(file => this.files.set(file.id, file));
    this.initialized = true;

    console.log(`📁 ${this.name} initialized with ${this.files.size} files`);
  }

  async listFiles(path?: string): Promise<FileData[]> {
    if (!this.initialized) {
      await this.initialize();
    }

    const allFiles = Array.from(this.files.values());

    if (path && path !== '/') {
      return allFiles.filter(file => file.path.startsWith(path));
    }

    return allFiles;
  }

  async getFile(id: string): Promise<FileData> {
    if (!this.initialized) {
      await this.initialize();
    }

    const file = this.files.get(id);
    if (!file) {
      throw new Error(`File not found: ${id}`);
    }

    return file;
  }

  async createFile(fileData: Partial<FileData>): Promise<FileData> {
    if (!this.initialized) {
      await this.initialize();
    }

    const id = fileData.id || `file-${Date.now()}`;
    const name = fileData.name || 'Untitled';
    const path = fileData.path || `/${name}`;
    const extension = getFileExtension(name);
    const type = fileData.type || detectFileType(name, fileData.mimeType);
    const now = new Date();

    const newFile: FileData = {
      id,
      name,
      type,
      path,
      size: fileData.size || 0,
      extension,
      mimeType: fileData.mimeType,
      createdAt: fileData.createdAt || now,
      modifiedAt: fileData.modifiedAt || now,
      thumbnail: fileData.thumbnail,
      color: fileData.color || getDefaultColor(type),
      scale: fileData.scale || getDefaultScale(type),
      content: fileData.content,
    };

    this.files.set(id, newFile);
    console.log(`✅ Created file: ${name} (${id})`);

    return newFile;
  }

  async updateFile(id: string, updates: Partial<FileData>): Promise<FileData> {
    if (!this.initialized) {
      await this.initialize();
    }

    const file = this.files.get(id);
    if (!file) {
      throw new Error(`File not found: ${id}`);
    }

    const updatedFile: FileData = {
      ...file,
      ...updates,
      id: file.id,
      modifiedAt: new Date(),
    };

    this.files.set(id, updatedFile);
    console.log(`✏️ Updated file: ${updatedFile.name} (${id})`);

    return updatedFile;
  }

  async deleteFile(id: string): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    const file = this.files.get(id);
    if (!file) {
      throw new Error(`File not found: ${id}`);
    }

    this.files.delete(id);
    console.log(`🗑️ Deleted file: ${file.name} (${id})`);
  }

  async getFileContent(id: string): Promise<Blob | string> {
    if (!this.initialized) {
      await this.initialize();
    }

    const file = this.files.get(id);
    if (!file) {
      throw new Error(`File not found: ${id}`);
    }

    if (file.content) {
      return file.content;
    }

    return this.generateMockContent(file);
  }

  isAvailable(): boolean {
    return true;
  }

  private createMockFile(
    id: string,
    name: string,
    path: string,
    size: number,
    customColor?: string
  ): FileData {
    const extension = getFileExtension(name);
    const type = detectFileType(name);
    const now = new Date();
    const daysAgo = Math.floor(Math.random() * 30);
    const createdAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

    const fileData = {
      id,
      name,
      type,
      path,
      size,
      extension,
      createdAt,
      modifiedAt: new Date(createdAt.getTime() + Math.random() * daysAgo * 24 * 60 * 60 * 1000),
      color: customColor || getDefaultColor(type),
      scale: getDefaultScale(type),
    };

    console.log(`📦 Created ${name}: type=${type}, scale=[${fileData.scale.join(', ')}], color=${fileData.color}`);

    return fileData;
  }

  private generateMockContent(file: FileData): string {
    switch (file.type) {
      case 'text':
      case 'code':
        return `This is mock content for ${file.name}\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit.`;
      case 'image':
        return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2NjYyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiBmaWxsPSIjMzMzIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5JbWFnZTwvdGV4dD48L3N2Zz4=';
      default:
        return `Mock content for ${file.name}`;
    }
  }
}
