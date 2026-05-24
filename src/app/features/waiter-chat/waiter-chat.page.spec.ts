import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaiterChatPage } from './waiter-chat.page';

describe('WaiterChatPage', () => {
  let component: WaiterChatPage;
  let fixture: ComponentFixture<WaiterChatPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(WaiterChatPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
