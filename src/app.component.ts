
import { Component, ChangeDetectionStrategy, signal, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeminiService } from './services/gemini.service';

// Declare the mammoth library which is loaded from a CDN
declare var mammoth: any;

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule],
  providers: [GeminiService],
})
export class AppComponent {
  activeTab: WritableSignal<'text' | 'document' | 'image'> = signal('text');
  inputText: WritableSignal<string> = signal('');
  inputImage: WritableSignal<{ base64: string; mimeType: string; name: string; } | null> = signal(null);
  targetLanguage: WritableSignal<string> = signal('Vietnamese');
  translationResult: WritableSignal<string> = signal('');
  isLoading: WritableSignal<boolean> = signal(false);
  errorMessage: WritableSignal<string> = signal('');
  copyButtonText: WritableSignal<string> = signal('Sao chép');

  languages: { code: string; name: string }[] = [
    { code: 'Vietnamese', name: 'Tiếng Việt' },
    { code: 'English', name: 'Tiếng Anh' },
    { code: 'Spanish', name: 'Tiếng Tây Ban Nha' },
    { code: 'French', name: 'Tiếng Pháp' },
    { code: 'German', name: 'Tiếng Đức' },
    { code: 'Japanese', name: 'Tiếng Nhật' },
    { code: 'Korean', name: 'Tiếng Hàn' },
    { code: 'Chinese', name: 'Tiếng Trung' },
    { code: 'Russian', name: 'Tiếng Nga' },
  ];

  constructor(private geminiService: GeminiService) {}

  selectTab(tab: 'text' | 'document' | 'image'): void {
    this.activeTab.set(tab);
    this.resetInputs();
  }

  private resetInputs(): void {
      this.inputText.set('');
      this.inputImage.set(null);
      this.translationResult.set('');
      this.errorMessage.set('');
  }

  onTextInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.inputText.set(target.value);
  }

  onLanguageChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.targetLanguage.set(target.value);
  }
  
  async onFileChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      return;
    }

    const file = input.files[0];
    this.isLoading.set(true);
    this.resetInputs(); // Clear previous state

    if (this.activeTab() === 'document') {
        if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx')) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const arrayBuffer = e.target?.result as ArrayBuffer;
                try {
                    const result = await mammoth.extractRawText({ arrayBuffer });
                    this.inputText.set(result.value);
                    this.activeTab.set('text'); // Switch to text tab to show content
                } catch (error) {
                    console.error('Error parsing document:', error);
                    this.errorMessage.set('Không thể đọc tệp tài liệu. Vui lòng thử lại.');
                } finally {
                    this.isLoading.set(false);
                }
            };
            reader.onerror = () => {
                this.errorMessage.set('Đã xảy ra lỗi khi đọc tệp.');
                this.isLoading.set(false);
            };
            reader.readAsArrayBuffer(file);
        } else {
            this.errorMessage.set('Vui lòng chọn tệp Word (.docx).');
            this.isLoading.set(false);
        }
    } else if (this.activeTab() === 'image') {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const base64String = (e.target?.result as string).split(',')[1];
                this.inputImage.set({
                    base64: base64String,
                    mimeType: file.type,
                    name: file.name
                });
                this.isLoading.set(false);
            };
            reader.onerror = () => {
                this.errorMessage.set('Đã xảy ra lỗi khi đọc tệp hình ảnh.');
                this.isLoading.set(false);
            };
            reader.readAsDataURL(file);
        } else {
            this.errorMessage.set('Vui lòng chọn một tệp hình ảnh.');
            this.isLoading.set(false);
        }
    }
     // Reset the file input value so the user can upload the same file again
     input.value = '';
  }

  async translate(): Promise<void> {
    if (!this.inputText() && !this.inputImage()) {
        this.errorMessage.set('Vui lòng nhập văn bản hoặc tải lên tệp để dịch.');
        return;
    }
    
    this.isLoading.set(true);
    this.translationResult.set('');
    this.errorMessage.set('');

    try {
      let result = '';
      if (this.inputImage()) {
        const { base64, mimeType } = this.inputImage()!;
        result = await this.geminiService.translateImage(base64, mimeType, this.targetLanguage());
      } else {
        result = await this.geminiService.translateText(this.inputText(), this.targetLanguage());
      }
      this.translationResult.set(result);
    } catch (error) {
      console.error('Translation error:', error);
      this.errorMessage.set('Đã xảy ra lỗi trong quá trình dịch. Vui lòng thử lại.');
    } finally {
      this.isLoading.set(false);
    }
  }

  copyResult(): void {
    if (this.translationResult()) {
      navigator.clipboard.writeText(this.translationResult()).then(() => {
        this.copyButtonText.set('Đã sao chép!');
        setTimeout(() => this.copyButtonText.set('Sao chép'), 2000);
      });
    }
  }
}
