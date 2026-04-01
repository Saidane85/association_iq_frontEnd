import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dayTranslate',
  standalone: true
})
export class DayTranslatePipe implements PipeTransform {
  private dayTranslations: { [key: string]: string } = {
    'MONDAY': 'الإثنين',
    'TUESDAY': 'الثلاثاء',
    'WEDNESDAY': 'الأربعاء',
    'THURSDAY': 'الخميس',
    'FRIDAY': 'الجمعة',
    'SATURDAY': 'السبت',
    'SUNDAY': 'الأحد',
    'Monday': 'الإثنين',
    'Tuesday': 'الثلاثاء',
    'Wednesday': 'الأربعاء',
    'Thursday': 'الخميس',
    'Friday': 'الجمعة',
    'Saturday': 'السبت',
    'Sunday': 'الأحد'
  };

  transform(day: string): string {
    return this.dayTranslations[day] || day;
  }
}