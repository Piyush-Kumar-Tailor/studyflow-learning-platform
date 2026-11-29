import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyQuizAttempts } from './my-quiz-attempts';

describe('MyQuizAttempts', () => {
  let component: MyQuizAttempts;
  let fixture: ComponentFixture<MyQuizAttempts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyQuizAttempts],
    }).compileComponents();

    fixture = TestBed.createComponent(MyQuizAttempts);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
